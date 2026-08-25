require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const { Sequelize, DataTypes, Op } = require('sequelize');
const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors()); 
app.use(express.json({ limit: '50mb' })); 

const JWT_SECRET = process.env.JWT_SECRET || 'shieldsource_jwt_secret_key_2026';

// --- DATABASE CONNECTION (XAMPP Default) ---
const sequelize = new Sequelize('shieldsource', 'root', '', {
    host: 'localhost',
    dialect: 'mysql',
    logging: false 
});

// ============================================================
//  DATABASE MODELS
// ============================================================

const User = sequelize.define('User', {
    name:          { type: DataTypes.STRING, allowNull: false },
    email:         { type: DataTypes.STRING, allowNull: false, unique: true },
    password_hash: { type: DataTypes.STRING, allowNull: false },
    role:          { type: DataTypes.ENUM('Victim', 'Expert', 'Admin'), allowNull: false, defaultValue: 'Victim' }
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

// ============================================================
//  DATABASE SETUP — Pre-seed Expert & Admin (NOT public signup)
// ============================================================

async function setupDatabase() {
    await sequelize.sync({ force: true });

    const expertPass = await bcrypt.hash('expert@123', 10);
    const adminPass  = await bcrypt.hash('admin@123', 10);

    // These privileged accounts are created by the system administrator,
    // NOT through public registration. This is realistic and secure.
    await User.bulkCreate([
        { name: 'Govinda',            email: 'expert@shieldsource.com', password_hash: expertPass, role: 'Expert' },
        { name: 'Mohammad Farooque',   email: 'admin@shieldsource.com',  password_hash: adminPass,  role: 'Admin' },
    ]);

    console.log('  ✓ Pre-seeded accounts:');
    console.log('    Expert → expert@shieldsource.com / expert@123');
    console.log('    Admin  → admin@shieldsource.com  / admin@123');
    console.log('    (Victims register themselves through the public portal)');
}

// ============================================================
//  SECURITY CONFIGURATION
// ============================================================

const ENCRYPTION_KEY = Buffer.from(
    process.env.ENCRYPTION_KEY || '8f434346648f6b96b34d283c79a40552d4b9671d2b8b9813589b9104c86b35d5',
    'hex'
);
const IV_LENGTH = 16;

// ============================================================
//  AUTHENTICATION MIDDLEWARE
// ============================================================

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied. Please log in.' });

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ error: 'Session expired. Please log in again.' });
        req.user = decoded;
        next();
    });
}

function requireRole(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: `Access denied. ${roles.join(' or ')} role required.` });
        }
        next();
    };
}

// Helper: write an audit log entry
async function writeAuditLog(userId, userName, action, details, targetId) {
    await AuditLog.create({ user_id: userId, user_name: userName, action, details, target_id: targetId || null });
}

// Helper: find the expert with the fewest open assignments (round-robin load balancing)
async function findAvailableExpert() {
    const experts = await User.findAll({ where: { role: 'Expert' } });
    if (experts.length === 0) return null;

    let bestExpert = experts[0];
    let minLoad = Infinity;

    for (const expert of experts) {
        const count = await Incident.count({
            where: { assigned_expert_id: expert.id, status: { [Op.ne]: 'Resolved' } }
        });
        if (count < minLoad) {
            minLoad = count;
            bestExpert = expert;
        }
    }
    return bestExpert;
}

// ============================================================
//  AUTH ROUTES
// ============================================================

// PUBLIC REGISTRATION — Only allows "Victim" role
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        const existing = await User.findOne({ where: { email } });
        if (existing) return res.status(400).json({ error: 'An account with this email already exists.' });

        const hashedPassword = await bcrypt.hash(password, 10);

        // IMPORTANT: Role is always "Victim" for public registration.
        // Expert and Admin accounts are pre-provisioned by the system.
        const newUser = await User.create({
            name,
            email,
            password_hash: hashedPassword,
            role: 'Victim'
        });

        await writeAuditLog(newUser.id, name, 'USER_REGISTERED', `New victim account created: ${email}`, newUser.id);

        res.json({ message: 'Account created successfully. Please log in.', userId: newUser.id });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
});

// LOGIN — All roles use the same login endpoint
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });

        if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

        const token = jwt.sign(
            { id: user.id, role: user.role, name: user.name, email: user.email },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        await writeAuditLog(user.id, user.name, 'USER_LOGIN', `${user.role} logged in from frontend`, null);

        res.json({
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Login failed. Please try again.' });
    }
});

// ============================================================
//  VICTIM ROUTES
// ============================================================

// SUBMIT INCIDENT — Hash → Encrypt → AI Triage → Auto-Assign Expert → Save
app.post('/api/incident', authenticateToken, async (req, res) => {
    const { description, fileName, evidenceContent } = req.body;

    if (!description) return res.status(400).json({ error: 'Please describe the incident.' });
    if (!evidenceContent || !fileName) return res.status(400).json({ error: 'Please attach evidence.' });

    console.log(`\n--> [INCIDENT] New report from ${req.user.name} (ID: ${req.user.id})`);

    // STEP 1: SHA-256 Hashing (immediate integrity fingerprint)
    const hash = crypto.createHash('sha256').update(evidenceContent).digest('hex');
    console.log(`    ✓ SHA-256 Hash: ${hash.substring(0, 20)}...`);

    // STEP 2: AES-256-CBC Encryption (evidence at rest)
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(evidenceContent, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const finalEncrypted = iv.toString('hex') + ':' + encrypted;
    console.log(`    ✓ AES-256 Encrypted (${finalEncrypted.length} chars)`);

    // STEP 3: AI Triage Engine Classification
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

    // STEP 4: Auto-assign to the least-loaded Expert
    const expert = await findAvailableExpert();
    const expertId = expert ? expert.id : null;
    const expertName = expert ? expert.name : 'Unassigned';
    console.log(`    ✓ Auto-assigned to: ${expertName}`);

    try {
        // STEP 5: Save to MySQL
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

// MY REPORTS — Victim can see the incidents THEY submitted + status
app.get('/api/my-incidents', authenticateToken, async (req, res) => {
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
        console.error('Fetch Error:', error);
        res.status(500).json({ error: 'Failed to fetch your reports.' });
    }
});

// ============================================================
//  EXPERT ROUTES
// ============================================================

// EXPERT QUEUE — Incidents assigned to this specific expert
app.get('/api/expert/incidents', authenticateToken, requireRole('Expert'), async (req, res) => {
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

// UPDATE STATUS — Expert marks ticket as "In Progress" or "Resolved"
app.put('/api/incident/:id/status', authenticateToken, requireRole('Expert'), async (req, res) => {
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

// ============================================================
//  EVIDENCE ROUTES (Expert + Admin)
// ============================================================

// DECRYPT SINGLE EVIDENCE — Expert can only view their assigned, Admin can view all
app.get('/api/evidence/:id/decrypt', authenticateToken, requireRole('Expert', 'Admin'), async (req, res) => {
    try {
        const ev = await Evidence.findByPk(req.params.id);
        if (!ev) return res.status(404).json({ error: 'Evidence not found.' });

        // If Expert, verify this evidence belongs to one of their assigned incidents
        if (req.user.role === 'Expert') {
            const incident = await Incident.findOne({
                where: { id: ev.incident_id, assigned_expert_id: req.user.id }
            });
            if (!incident) return res.status(403).json({ error: 'You are not assigned to this incident.' });
        }

        // Decrypt the evidence
        const parts = ev.encrypted_evidence.split(':');
        const iv = Buffer.from(parts.shift(), 'hex');
        const encText = parts.join(':');
        const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        let decrypted = decipher.update(encText, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        await writeAuditLog(req.user.id, req.user.name, 'EVIDENCE_DECRYPTED',
            `Decrypted evidence #${ev.id} (${ev.file_name}) for incident #${ev.incident_id}`,
            ev.incident_id
        );

        res.json({
            id: ev.id,
            file_name: ev.file_name,
            sha256_hash: ev.sha256_hash,
            decrypted_content: decrypted,
            incident_id: ev.incident_id,
        });
    } catch (error) {
        console.error('Decryption Error:', error);
        res.status(500).json({ error: 'Failed to decrypt evidence.' });
    }
});

// ============================================================
//  ADMIN ROUTES
// ============================================================

// ADMIN STATS
app.get('/api/admin/stats', authenticateToken, requireRole('Admin'), async (req, res) => {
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

// ALL INCIDENTS (with decrypted evidence)
app.get('/api/incidents', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        console.log('--> Admin requesting incident logs...');
        const incidents = await Incident.findAll({
            include: [
                { model: Evidence, as: 'evidence', attributes: ['id', 'file_name', 'sha256_hash'] },
                { model: User, as: 'reporter', attributes: ['name', 'email'] },
                { model: User, as: 'assignedExpert', attributes: ['name'] },
            ],
            order: [['createdAt', 'DESC']],
        });

        const result = incidents.map(inc => {
            const evList = inc.evidence || [];
            const evidenceItems = evList.map(ev => ({
                id: ev.id,
                file_name: ev.file_name,
                sha256_hash: ev.sha256_hash,
            }));

            return {
                id: inc.id,
                description: inc.description,
                category: inc.category,
                severity: inc.severity,
                status: inc.status,
                reporter_name: inc.reporter?.name || 'Unknown',
                reporter_email: inc.reporter?.email || '',
                expert_name: inc.assignedExpert?.name || 'Unassigned',
                evidence: evidenceItems,
                createdAt: inc.createdAt,
            };
        });

        await writeAuditLog(req.user.id, req.user.name, 'ADMIN_VIEWED_ALL_INCIDENTS',
            `Viewed ${result.length} incident(s)`, null
        );

        res.json(result);
    } catch (error) {
        console.error('Admin Incidents Error:', error);
        res.status(500).json({ error: 'Failed to fetch incidents: ' + error.message });
    }
});

// AUDIT LOGS
app.get('/api/auditlogs', authenticateToken, requireRole('Admin'), async (req, res) => {
    try {
        const logs = await AuditLog.findAll({ order: [['createdAt', 'DESC']], limit: 100 });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch audit logs.' });
    }
});

// ============================================================
//  GLOBAL ERROR HANDLER
// ============================================================

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error.' });
});

// ============================================================
//  START SERVER
// ============================================================

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
    console.log(`\n╔══════════════════════════════════════════════════╗`);
    console.log(`║   ShieldSource Backend — Running on port ${PORT}     ║`);
    console.log(`╚══════════════════════════════════════════════════╝\n`);
    try {
        await sequelize.authenticate();
        console.log('  ✓ MySQL database connected successfully');
        await setupDatabase();
        console.log('  ✓ Database synchronized\n');
    } catch (error) {
        console.error('  ✗ Database connection failed:', error.message);
    }
});