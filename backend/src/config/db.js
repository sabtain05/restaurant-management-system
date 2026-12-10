const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')
    ? false
    : (process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false)
});

pool.on('error', (err) => console.error('Unexpected PostgreSQL pool error:', err));
module.exports = pool;
