require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, '../database/schema.sql'), 'utf8');
    await pool.query(sql);
    const migration = fs.readFileSync(path.join(__dirname, '../database/guest_ordering_migration.sql'), 'utf8');
    await pool.query(migration);
    const menuSeed = fs.readFileSync(path.join(__dirname, '../database/premium_menu_seed.sql'), 'utf8');
    await pool.query(menuSeed);
    console.log('Database schema, guest ordering migration and premium menu initialized successfully.');
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
