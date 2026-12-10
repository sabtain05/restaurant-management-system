require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

(async () => {
  try {
    const name = process.env.ADMIN_NAME || 'System Administrator';
    const email = process.env.ADMIN_EMAIL || 'admin@rms.local';
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password === 'ChangeMe123!') {
      console.error('Set a private ADMIN_PASSWORD in your .env file before seeding the admin.');
      process.exitCode = 1;
      return;
    }
    const hash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO users (full_name,email,password_hash,role)
       VALUES ($1,$2,$3,'admin')
       ON CONFLICT (email) DO NOTHING`,
      [name,email,hash]
    );
    console.log(`Admin account ready for ${email}. If it already existed, its password was not changed.`);
  } catch (error) {
    console.error('Admin seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
