const express = require('express');
const { Incident, Evidence, User, AuditLog } = require('../models');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { writeAuditLog } = require('../utils/logger');

const router = express.Router();

router.get('/stats', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const totalIncidents = await Incident.count();
        const openIncidents = await Incident.count({ where: { status: 'Open' } });
        const resolvedIncidents = await Incident.count({ where: { status: 'Resolved' } });
        const totalUsers = await User.count();
        const totalExperts = await User.count({ where: { role: 'Expert', is_verified: true } });
        const unverifiedExperts = await User.count({ where: { role: 'Expert', is_verified: false } });

        res.json({ totalIncidents, openIncidents, resolvedIncidents, totalUsers, totalExperts, unverifiedExperts });
    } catch (error) {
        res.status(500).json({ error: 'Failed to compute stats.' });
    }
});

router.get('/auditlogs', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const logs = await AuditLog.findAll({ order: [['createdAt', 'DESC']], limit: 100 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch audit logs.' });
    }
});

// GET UNVERIFIED EXPERTS
router.get('/experts/unverified', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const experts = await User.findAll({
            where: { role: 'Expert', is_verified: false },
            attributes: ['id', 'name', 'email', 'expertise', 'cnic_front', 'cnic_back', 'credentials', 'createdAt']
        });
        res.json(experts);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch unverified experts.' });
    }
});

// VERIFY EXPERT
router.post('/experts/:id/verify', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const expert = await User.findByPk(req.params.id);
        if (!expert || expert.role !== 'Expert') {
            return res.status(404).json({ error: 'Expert not found.' });
        }
        
        expert.is_verified = true;
        await expert.save();

        await writeAuditLog(req.user.id, req.user.name, 'EXPERT_VERIFIED', "Approved expert account: " + expert.email, expert.id);

        res.json({ message: 'Expert verified successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to verify expert.' });
    }
});

module.exports = router;
