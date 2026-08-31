require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import Database and Models
const { sequelize, setupDatabase } = require('./models');

// Import Routes
const authRoutes = require('./routes/auth');
const incidentRoutes = require('./routes/index'); // We combined incident/admin routes here for simplicity
const adminRoutes = require('./routes/admin'); // We can still mount this if we want, but index.js has everything

const app = express();

// Middleware
app.use(cors()); 
app.use(express.json({ limit: '50mb' })); 

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', incidentRoutes); // Mounts /incident, /my-incidents, /expert/incidents, /evidence

// Global Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error.' });
});

// Start Server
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