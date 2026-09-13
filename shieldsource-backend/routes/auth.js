const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { User } = require('../models');
const { writeAuditLog } = require('../utils/logger');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const uploadDir = path.join(__dirname, '../secure_uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) return cb(null, true);
    cb(new Error('Only images and PDFs are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/register', upload.fields([{ name: 'cnic_front', maxCount: 1 }, { name: 'cnic_back', maxCount: 1 }, { name: 'credentials', maxCount: 1 }]), async (req, res) => {
    try {
        const { name, email, password, role, expertise } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters.' });
        }

        const requestedRole = role === 'Expert' ? 'Expert' : 'Victim';
        
        if (requestedRole === 'Expert') {
            if (!req.files || !req.files['cnic_front'] || !req.files['cnic_back']) {
                return res.status(400).json({ error: 'Experts must upload CNIC front and back.' });
            }
        }

        const existing = await User.findOne({ where: { email } });
        if (existing) return res.status(400).json({ error: 'An account with this email already exists.' });

        const hashedPassword = await bcrypt.hash(password, 10);
        
        let cnicFrontPath = null, cnicBackPath = null, credsPath = null;
        if (req.files) {
            if (req.files['cnic_front']) cnicFrontPath = req.files['cnic_front'][0].filename;
            if (req.files['cnic_back']) cnicBackPath = req.files['cnic_back'][0].filename;
            if (req.files['credentials']) credsPath = req.files['credentials'][0].filename;
        }

        const isVerified = requestedRole === 'Victim';

        const newUser = await User.create({
            name,
            email,
            password_hash: hashedPassword,
            role: requestedRole,
            expertise: requestedRole === 'Expert' ? expertise : null,
            is_verified: isVerified,
            cnic_front: cnicFrontPath,
            cnic_back: cnicBackPath,
            credentials: credsPath
        });

        await writeAuditLog(newUser.id, name, 'USER_REGISTERED', "New " + requestedRole + " account created: " + email, newUser.id);

        const msg = requestedRole === 'Expert' 
            ? 'Expert account created. Please wait for an Administrator to verify your documents before you can log in.'
            : 'Account created successfully. Please log in.';

        res.json({ message: msg, userId: newUser.id });
    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ where: { email } });

        if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

        if (user.role === 'Expert' && !user.is_verified) {
            await writeAuditLog(user.id, user.name, 'FAILED_LOGIN', 'Unverified expert attempted login', null);
            return res.status(403).json({ error: 'Your expert account is pending Administrator review. You cannot login yet.' });
        }

        const token = jwt.sign(
            { id: user.id, role: user.role, name: user.name, email: user.email },
            JWT_SECRET,
            { expiresIn: '12h' }
        );

        await writeAuditLog(user.id, user.name, 'USER_LOGIN', user.role + ' logged in from frontend', null);

        res.json({
            token,
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Login failed. Please try again.' });
    }
});

module.exports = router;
