
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');

const allowedRoles = ['admin', 'employee', 'hr', 'finance', 'customer'];

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password, portal } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: 'Email and password are required'
    });
  }

  const result = await pool.query(
    `SELECT id, full_name, email, password_hash, role, is_active
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email.trim()]
  );

  const user = result.rows[0];

  if (
    !user ||
    !user.is_active ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    return res.status(401).json({
      message: 'Invalid email or password'
    });
  }

  if (!allowedRoles.includes(user.role)) {
    return res.status(403).json({
      message: 'Invalid account role'
    });
  }

  if (
    portal &&
    user.role !== String(portal).toLowerCase()
  ) {
    return res.status(403).json({
      message: `This account does not belong to the ${portal} Portal.`
    });
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d'
    }
  );

  res.json({
    message: 'Login successful',
    token,
    user: {
      id: user.id,
      name: user.full_name,
      email: user.email,
      role: user.role
    }
  });
}));

router.get('/me', authenticate, asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT id, full_name, email, role, is_active, created_at
     FROM users
     WHERE id = $1`,
    [req.user.id]
  );

  if (!result.rows[0] || !result.rows[0].is_active) {
    return res.status(404).json({
      message: 'User not found or inactive'
    });
  }

  res.json({ user: result.rows[0] });
}));

module.exports = router;
