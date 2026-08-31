const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { writeAuditLog } = require('../utils/logger');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// PUBLIC REGISTRATION — Only allows "Victim" role
router.post('/register', async (req, res) => {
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
router.post('/login', async (req, res) => {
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

module.exports = router;
