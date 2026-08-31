const express = require('express');
const { Incident, Evidence, User, AuditLog } = require('../models');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { writeAuditLog } = require('../utils/logger');

const router = express.Router();

// ADMIN STATS
router.get('/stats', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const totalIncidents = await Incident.count();
        const openIncidents = await Incident.count({ where: { status: 'Open' } });
        const resolvedIncidents = await Incident.count({ where: { status: 'Resolved' } });
        const totalUsers = await User.count();
        const totalExperts = await User.count({ where: { role: 'Expert' } });
        const totalVictims = await User.count({ where: { role: 'Victim' } });

        res.json({ totalIncidents, openIncidents, resolvedIncidents, totalUsers, totalExperts, totalVictims });
    } catch (error) {
        res.status(500).json({ error: 'Failed to compute stats.' });
    }
});

// AUDIT LOGS
router.get('/auditlogs', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const logs = await AuditLog.findAll({ order: [['createdAt', 'DESC']], limit: 100 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch audit logs.' });
    }
});

module.exports = router;
