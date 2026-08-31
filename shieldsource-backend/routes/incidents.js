const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const { Incident, Evidence, User } = require('../models');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { writeAuditLog } = require('../utils/logger');
const { findAvailableExpert } = require('../utils/expertAssign');

const router = express.Router();

const ENCRYPTION_KEY = Buffer.from(
    process.env.ENCRYPTION_KEY || '8f434346648f6b96b34d283c79a40552d4b9671d2b8b9813589b9104c86b35d5',
    'hex'
);
const IV_LENGTH = 16;

// SUBMIT INCIDENT
router.post('/', authenticateToken, async (req, res) => {
    const { description, fileName, evidenceContent } = req.body;

    if (!description) return res.status(400).json({ error: 'Please describe the incident.' });
    if (!evidenceContent || !fileName) return res.status(400).json({ error: 'Please attach evidence.' });

    console.log(`\n--> [INCIDENT] New report from ${req.user.name} (ID: ${req.user.id})`);

    const hash = crypto.createHash('sha256').update(evidenceContent).digest('hex');
    console.log(`    ✓ SHA-256 Hash: ${hash.substring(0, 20)}...`);

    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(evidenceContent, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const finalEncrypted = iv.toString('hex') + ':' + encrypted;
    console.log(`    ✓ AES-256 Encrypted (${finalEncrypted.length} chars)`);

    let aiCategory = 'General Incident';
    let aiSeverity = 3;
    try {
        console.log('    → Contacting AI Triage Engine...');
        const aiRes = await axios.post('http://127.0.0.1:8000/api/predict', { text: description }, { timeout: 5000 });
        aiCategory = aiRes.data.category;
        aiSeverity = aiRes.data.severity;
        console.log(`    ✓ AI Classification: ${aiCategory} (Severity: ${aiSeverity}/10)`);
    } catch {
        console.warn('    ⚠ AI Engine offline — using fallback keyword classifier');
        const d = description.toLowerCase();
        if (d.includes('phish') || d.includes('fake email') || d.includes('suspicious link')) { aiCategory = 'Phishing'; aiSeverity = 7; }
        else if (d.includes('malware') || d.includes('virus') || d.includes('ransomware') || d.includes('trojan')) { aiCategory = 'Malware'; aiSeverity = 9; }
        else if (d.includes('unauthorized') || d.includes('hacked') || d.includes('brute force') || d.includes('password')) { aiCategory = 'Unauthorized Access'; aiSeverity = 8; }
        else { aiCategory = 'Suspicious Activity'; aiSeverity = 4; }
    }

    const expert = await findAvailableExpert(aiCategory);
    const expertId = expert ? expert.id : null;
    const expertName = expert ? expert.name : 'Unassigned';
    console.log(`    ✓ Auto-assigned to: ${expertName}`);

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
            `Incident #${newIncident.id} created | Category: ${aiCategory} | Severity: ${aiSeverity} | Assigned to: ${expertName}`,
            newIncident.id
        );

        console.log(`    ✓ Incident #${newIncident.id} saved successfully.\n`);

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

// UPDATE STATUS
router.put('/:id/status', authenticateToken, requireRole('Expert'), async (req, res) => {
    try {
        const { status } = req.body;
        if (!['Open', 'In Progress', 'Resolved'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status value.' });
        }

        const incident = await Incident.findByPk(req.params.id);
        if (!incident) return res.status(404).json({ error: 'Incident not found.' });
        if (incident.assigned_expert_id !== req.user.id) {
            return res.status(403).json({ error: 'This incident is not assigned to you.' });
        }

        incident.status = status;
        await incident.save();

        await writeAuditLog(req.user.id, req.user.name, 'STATUS_UPDATED',
            `Incident #${incident.id} status changed to "${status}"`,
            incident.id
        );

        res.json({ message: `Status updated to "${status}".` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update status.' });
    }
});

module.exports = router;
