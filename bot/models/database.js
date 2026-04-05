const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function initDatabase() {
    // 1. Create tickets table for Session Persistence & Cleanup
    const ticketsQuery = `
        CREATE TABLE IF NOT EXISTS active_tickets (
            channel_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            ticket_type TEXT NOT NULL,
            ai_active BOOLEAN DEFAULT TRUE,
            current_step INTEGER DEFAULT 0,
            responses JSONB DEFAULT '[]'::jsonb,
            claimed_by TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;

    // 2. Create transactions table for EDM Transaction History
    const edmQuery = `
        CREATE TABLE IF NOT EXISTS edm_transactions (
            id SERIAL PRIMARY KEY,
            user_id TEXT NOT NULL,
            item_name TEXT NOT NULL,
            channel_id TEXT,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;

    try {
        await pool.query(ticketsQuery);
        await pool.query(edmQuery);
        console.log("✅ Database tables initialized successfully.");
    } catch (err) {
        console.error("❌ Error initializing database:", err);
    }
}

module.exports = { pool, initDatabase };