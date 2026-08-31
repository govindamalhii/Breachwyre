const { AuditLog } = require('../models');

async function writeAuditLog(userId, userName, action, details, targetId) {
    await AuditLog.create({ user_id: userId, user_name: userName, action, details, target_id: targetId || null });
}

module.exports = { writeAuditLog };
