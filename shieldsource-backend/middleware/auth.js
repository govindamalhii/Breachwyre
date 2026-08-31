const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'shieldsource_jwt_secret_key_2026';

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

module.exports = { authenticateToken, requireRole, JWT_SECRET };
