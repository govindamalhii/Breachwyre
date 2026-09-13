const { DataTypes, Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
    name:          { type: DataTypes.STRING, allowNull: false },
    email:         { type: DataTypes.STRING, allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role:          { type: DataTypes.ENUM('Victim', 'Expert', 'Admin'), allowNull: false, defaultValue: 'Victim' },
    expertise:     { type: DataTypes.STRING, allowNull: true },
    is_verified:   { type: DataTypes.BOOLEAN, defaultValue: true },
    cnic_front:    { type: DataTypes.STRING, allowNull: true },
    cnic_back:     { type: DataTypes.STRING, allowNull: true },
    credentials:   { type: DataTypes.STRING, allowNull: true }
});

const Incident = sequelize.define('Incident', {
    reporter_id:        { type: DataTypes.INTEGER, allowNull: false },
    description:        { type: DataTypes.TEXT, allowNull: false },
    category:           { type: DataTypes.STRING, allowNull: true },
    severity:           { type: DataTypes.INTEGER, allowNull: true },
    status:             { type: DataTypes.ENUM('Open', 'In Progress', 'Resolved'), defaultValue: 'Open' },
    assigned_expert_id: { type: DataTypes.INTEGER, allowNull: true }
});

const Evidence = sequelize.define('Evidence', {
    incident_id:        { type: DataTypes.INTEGER, allowNull: false },
    file_name:          { type: DataTypes.STRING, allowNull: false },
    sha256_hash:        { type: DataTypes.STRING, allowNull: false },
    encrypted_evidence: { type: DataTypes.TEXT('long'), allowNull: false },
});

const AuditLog = sequelize.define('AuditLog', {
    user_id:   { type: DataTypes.INTEGER, allowNull: false },
    user_name: { type: DataTypes.STRING, allowNull: true },
    action:    { type: DataTypes.STRING, allowNull: false },
    details:   { type: DataTypes.TEXT, allowNull: true },
    target_id: { type: DataTypes.INTEGER, allowNull: true },
});

const Message = sequelize.define('Message', {
    incident_id: { type: DataTypes.INTEGER, allowNull: false },
    sender_id:   { type: DataTypes.INTEGER, allowNull: false },
    content:     { type: DataTypes.TEXT, allowNull: false }
});

User.hasMany(Incident, { foreignKey: 'reporter_id', as: 'reportedIncidents' });
User.hasMany(Incident, { foreignKey: 'assigned_expert_id', as: 'assignedIncidents' });
Incident.belongsTo(User, { foreignKey: 'reporter_id', as: 'reporter' });
Incident.belongsTo(User, { foreignKey: 'assigned_expert_id', as: 'assignedExpert' });
Incident.hasMany(Evidence, { foreignKey: 'incident_id', as: 'evidence' });
User.hasMany(AuditLog, { foreignKey: 'user_id' });

Incident.hasMany(Message, { foreignKey: 'incident_id', as: 'messages' });
Message.belongsTo(Incident, { foreignKey: 'incident_id' });
User.hasMany(Message, { foreignKey: 'sender_id', as: 'sentMessages' });
Message.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' });

async function setupDatabase() {
    await sequelize.sync({ force: true });

    const expertPass = await bcrypt.hash('expert@123', 10);
    const adminPass  = await bcrypt.hash('admin@123', 10);

    await User.bulkCreate([
        { name: 'Admin', email: 'admin@breachwyre.com', password_hash: adminPass, role: 'Admin', is_verified: true },
        { name: 'Alice (Network Sec)', email: 'alice@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Network Security', is_verified: true },
        { name: 'Bob (Digital Forensics)', email: 'bob@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Digital Forensics', is_verified: true },
        { name: 'Charlie (Malware Analysis)', email: 'charlie@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Malware Analysis', is_verified: true },
        { name: 'Diana (Cloud Security)', email: 'diana@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Cloud Security', is_verified: true },
        { name: 'Eve (Social Eng/Phishing)', email: 'eve@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Phishing', is_verified: true },
        { name: 'Frank (Incident Resp)', email: 'frank@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Incident Response', is_verified: true },
        { name: 'Grace (Identity & Access)', email: 'grace@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Unauthorized Access', is_verified: true },
        { name: 'Henry (Crypto Analysis)', email: 'henry@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Ransomware', is_verified: true },
        { name: 'Ivy (Web App Sec)', email: 'ivy@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Web Application Security', is_verified: true },
        { name: 'Jack (Data Privacy)', email: 'jack@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'Data Leak', is_verified: true },
        { name: 'Newbie Expert', email: 'new@breachwyre.com', password_hash: expertPass, role: 'Expert', expertise: 'General', is_verified: false }
    ]);
    console.log('Database synced. 10 Experts + 1 Admin seeded.');
}

module.exports = { sequelize, User, Incident, Evidence, AuditLog, Message, setupDatabase, Op };
