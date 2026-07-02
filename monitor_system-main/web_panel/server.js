const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Create MySQL connection pool
const pool = mysql.createPool({
    host: 'localhost',
    user: 'monitor',         // Change this if your DB user is different
    password: 'monitor123',  // Change this if your DB password is different
    database: 'monitor_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// API endpoint to fetch latest metrics
app.get('/api/metrics', async (req, res) => {
    try {
        // Fetch the last 60 records for the main performance table (approx 10 minutes if 10s interval)
        const [rows] = await pool.query(`
            SELECT * FROM server_performance 
            ORDER BY timestamp DESC 
            LIMIT 60
        `);
        // Return in chronological order
        res.json(rows.reverse());
    } catch (error) {
        console.error('Error fetching metrics:', error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

// API endpoint to fetch latest network details
app.get('/api/net_metrics', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT * FROM server_net_detail 
            WHERE net_name != 'lo'
            ORDER BY timestamp DESC 
            LIMIT 60
        `);
        res.json(rows.reverse());
    } catch (error) {
        console.error('Error fetching net metrics:', error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

app.listen(PORT, () => {
    console.log(`Web Panel is running at http://localhost:${PORT}`);
});
