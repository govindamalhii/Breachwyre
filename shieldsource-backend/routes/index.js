const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const { Incident, Evidence, User, Message } = require('../models');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { writeAuditLog } = require('../utils/logger');
const { findAvailableExpert } = require('../utils/expertAssign');

const router = express.Router();

const ENCRYPTION_KEY = Buffer.from(
    process.env.ENCRYPTION_KEY || '8f434346648f6b96b34d283c79a40552d4b9671d2b8b9813589b9104c86b35d5',
    'hex'
);
const IV_LENGTH = 16;

router.post('/incident', authenticateToken, async (req, res) => {
    const { description, fileName, evidenceContent } = req.body;

    if (!description) return res.status(400).json({ error: 'Please describe the incident.' });
    if (!evidenceContent || !fileName) return res.status(400).json({ error: 'Please attach evidence.' });

    const hash = crypto.createHash('sha256').update(evidenceContent).digest('hex');
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(evidenceContent, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const finalEncrypted = iv.toString('hex') + ':' + encrypted;

    let aiCategory = 'General Incident';
    let aiSeverity = 3;
    let requiredDomain = 'Incident Response';

    try {
        const aiRes = await axios.post('http://127.0.0.1:8000/api/predict', { text: description }, { timeout: 5000 });
        aiCategory = aiRes.data.category;
        aiSeverity = aiRes.data.severity;
        requiredDomain = aiRes.data.required_domain_expertise || aiCategory;
    } catch {
        const d = description.toLowerCase();
        if (d.includes('phish') || d.includes('fake email')) { aiCategory = 'Phishing'; aiSeverity = 7; requiredDomain = 'Phishing'; }
        else if (d.includes('malware') || d.includes('virus')) { aiCategory = 'Malware'; aiSeverity = 9; requiredDomain = 'Malware Analysis'; }
        else if (d.includes('unauthorized') || d.includes('hacked')) { aiCategory = 'Unauthorized Access'; aiSeverity = 8; requiredDomain = 'Unauthorized Access'; }
        else { aiCategory = 'Suspicious Activity'; aiSeverity = 4; requiredDomain = 'Incident Response'; }
    }

    const expert = await findAvailableExpert(requiredDomain);
    const expertId = expert ? expert.id : null;
    const expertName = expert ? expert.name : 'Unassigned';

    try {
        const newIncident = await Incident.create({
            reporter_id: req.user.id,
            description,
            category: aiCategory,
            severity: aiSeverity,
            assigned_expert_id: expertId,
        });

        await Evidence.create({
            incident_id: newIncident.id,
            file_name: fileName,
            sha256_hash: hash,
            encrypted_evidence: finalEncrypted,
        });

        await writeAuditLog(req.user.id, req.user.name, 'INCIDENT_REPORTED',
            'Incident #' + newIncident.id + ' created | Category: ' + aiCategory + ' | Assigned: ' + expertName,
            newIncident.id
        );

        res.json({
            status: 'Success',
            message: 'Incident secured and saved!',
            incident_id: newIncident.id,
            sha256_fingerprint: hash,
            category: aiCategory,
            severity: aiSeverity,
            assigned_to: expertName,
        });
    } catch (error) {
        console.error('Database Error:', error);
        res.status(500).json({ error: 'Failed to save incident.' });
    }
});

router.put('/incident/:id/status', authenticateToken, requireRole('Expert'), async (req, res) => {
    try {
        const { status } = req.body;
        if (!['Open', 'In Progress', 'Resolved'].includes(status)) return res.status(400).json({ error: 'Invalid status value.' });

        const incident = await Incident.findByPk(req.params.id);
        if (!incident) return res.status(404).json({ error: 'Incident not found.' });
        if (incident.assigned_expert_id !== req.user.id) return res.status(403).json({ error: 'This incident is not assigned to you.' });

        incident.status = status;
        await incident.save();

        await writeAuditLog(req.user.id, req.user.name, 'STATUS_UPDATED', 'Incident #' + incident.id + ' status changed to ' + status, incident.id);

        res.json({ message: 'Status updated to ' + status });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update status.' });
    }
});

router.get('/my-incidents', authenticateToken, async (req, res) => {
    try {
        const incidents = await Incident.findAll({
            where: { reporter_id: req.user.id },
            include: [
                { model: User, as: 'assignedExpert', attributes: ['name'] },
                { model: Evidence, as: 'evidence', attributes: ['id', 'file_name', 'sha256_hash'] }
            ],
            order: [['createdAt', 'DESC']],
        });
        res.json(incidents);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch your reports.' });
    }
});

router.get('/expert/incidents', authenticateToken, requireRole('Expert'), async (req, res) => {
    try {
        const incidents = await Incident.findAll({
            where: { assigned_expert_id: req.user.id },
            include: [
                { model: User, as: 'reporter', attributes: ['name', 'email'] },
                { model: Evidence, as: 'evidence', attributes: ['id', 'file_name', 'sha256_hash'] }
            ],
            order: [['severity', 'DESC'], ['createdAt', 'DESC']],
        });
        res.json(incidents);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch queue.' });
    }
});

router.get('/incidents', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const incidents = await Incident.findAll({
            include: [
                { model: Evidence, as: 'evidence', attributes: ['id', 'file_name', 'sha256_hash'] },
                { model: User, as: 'reporter', attributes: ['name', 'email'] },
                { model: User, as: 'assignedExpert', attributes: ['name'] },
            ],
            order: [['createdAt', 'DESC']],
        });

        const result = incidents.map(inc => {
            return {
                id: inc.id,
                description: inc.description,
                category: inc.category,
                severity: inc.severity,
                status: inc.status,
                reporter_name: inc.reporter?.name || 'Unknown',
                reporter_email: inc.reporter?.email || '',
                expert_name: inc.assignedExpert?.name || 'Unassigned',
                evidence: (inc.evidence || []).map(ev => ({ id: ev.id, file_name: ev.file_name, sha256_hash: ev.sha256_hash })),
                createdAt: inc.createdAt,
            };
        });
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch incidents.' });
    }
});

router.get('/evidence/:id/decrypt', authenticateToken, requireRole('Expert', 'Admin'), async (req, res) => {
    try {
        const ev = await Evidence.findByPk(req.params.id);
        if (!ev) return res.status(404).json({ error: 'Evidence not found.' });

        if (req.user.role === 'Expert') {
            const incident = await Incident.findOne({ where: { id: ev.incident_id, assigned_expert_id: req.user.id } });
            if (!incident) return res.status(403).json({ error: 'You are not assigned to this incident.' });
        }

        const parts = ev.encrypted_evidence.split(':');
        const iv = Buffer.from(parts.shift(), 'hex');
        const encText = parts.join(':');
        const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        let decrypted = decipher.update(encText, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        await writeAuditLog(req.user.id, req.user.name, 'EVIDENCE_DECRYPTED', 'Decrypted evidence #' + ev.id, ev.incident_id);

        res.json({ id: ev.id, file_name: ev.file_name, sha256_hash: ev.sha256_hash, decrypted_content: decrypted, incident_id: ev.incident_id });
    } catch (error) {
        res.status(500).json({ error: 'Failed to decrypt evidence.' });
    }
});

router.get('/incident/:id/chat', authenticateToken, async (req, res) => {
    try {
        const incident = await Incident.findByPk(req.params.id);
        if (!incident) return res.status(404).json({ error: 'Incident not found.' });
        
        if (req.user.role === 'Victim' && incident.reporter_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized. You can only view your own chats.' });
        }
        if (req.user.role === 'Expert' && incident.assigned_expert_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized. You are not assigned to this incident.' });
        }

        const messages = await Message.findAll({
            where: { incident_id: req.params.id },
            include: [{ model: User, as: 'sender', attributes: ['name', 'role'] }],
            order: [['createdAt', 'ASC']]
        });
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch messages.' });
    }
});

router.post('/incident/:id/chat', authenticateToken, async (req, res) => {
    try {
        const { content } = req.body;
        if (!content) return res.status(400).json({ error: 'Message content is required.' });

        const incident = await Incident.findByPk(req.params.id);
        if (!incident) return res.status(404).json({ error: 'Incident not found.' });

        if (req.user.role === 'Victim' && incident.reporter_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized.' });
        }
        if (req.user.role === 'Expert' && incident.assigned_expert_id !== req.user.id) {
            return res.status(403).json({ error: 'Unauthorized.' });
        }

        const newMessage = await Message.create({
            incident_id: req.params.id,
            sender_id: req.user.id,
            content
        });

        res.json({ message: 'Message sent', data: newMessage });
    } catch (error) {
        res.status(500).json({ error: 'Failed to send message.' });
    }
});

module.exports = router;
