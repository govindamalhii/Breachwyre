const { DataTypes, Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

const User = sequelize.define('User', {
    name:          { type: DataTypes.STRING, allowNull: false },
    email:         { type: DataTypes.STRING, allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role:          { type: DataTypes.ENUM('Victim', 'Expert', 'Admin'), allowNull: false, defaultValue: 'Victim' },
    expertise:     { type: DataTypes.STRING, allowNull: true }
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

// Relationships
User.hasMany(Incident, { foreignKey: 'reporter_id', as: 'reportedIncidents' });
User.hasMany(Incident, { foreignKey: 'assigned_expert_id', as: 'assignedIncidents' });
Incident.belongsTo(User, { foreignKey: 'reporter_id', as: 'reporter' });
Incident.belongsTo(User, { foreignKey: 'assigned_expert_id', as: 'assignedExpert' });
Incident.hasMany(Evidence, { foreignKey: 'incident_id', as: 'evidence' });
User.hasMany(AuditLog, { foreignKey: 'user_id' });

async function setupDatabase() {
    await sequelize.sync({ force: true });

    const expertPass = await bcrypt.hash('expert@123', 10);
    const adminPass  = await bcrypt.hash('admin@123', 10);

    await User.bulkCreate([
        { name: 'Govinda (Malware Expert)', email: 'expert@shieldsource.com', password_hash: expertPass, role: 'Expert', expertise: 'Malware' },
        { name: 'Neeraj (Social Engineering Expert)', email: 'social@shieldsource.com', password_hash: expertPass, role: 'Expert', expertise: 'Phishing' },
        { name: 'Lucky (Facebook/Social Media Expert)', email: 'facebook@shieldsource.com', password_hash: expertPass, role: 'Expert', expertise: 'Unauthorized Access' },
        { name: 'Mohammad Farooque',   email: 'admin@shieldsource.com',  password_hash: adminPass,  role: 'Admin' },
    ]);

    console.log('  ✓ Pre-seeded accounts:');
    console.log('    Malware Expert     → expert@shieldsource.com / expert@123');
    console.log('    Social Eng. Expert → social@shieldsource.com / expert@123');
    console.log('    Facebook Expert    → facebook@shieldsource.com / expert@123');
    console.log('    Admin              → admin@shieldsource.com  / admin@123');
    console.log('    (Victims register themselves through the public portal)');
}

module.exports = { sequelize, User, Incident, Evidence, AuditLog, setupDatabase, Op };
