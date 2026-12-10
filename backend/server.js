require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./src/config/db');
const authRoutes = require('./src/routes/auth');
const dashboardRoutes = require('./src/routes/dashboard');
const orderRoutes = require('./src/routes/orders');
const publicOrderingRoutes = require('./src/routes/publicOrdering');
const resourceRoutes = require('./src/routes/resources');
const employeeRoutes = require('./src/routes/employee');
const uploadRoutes = require('./src/routes/uploads');
const path = require('path');
const { notFound, errorHandler } = require('./src/middleware/errors');

const app = express();
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({
  origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
  credentials: true
}));
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d', immutable: true }));

app.get('/', (_req, res) => {
  res.json({ message: 'Restaurant Management System API is running', status: 'ok' });
});
app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) { next(error); }
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/public', publicOrderingRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/employee', employeeRoutes);
app.use('/api', resourceRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;
const server = app.listen(PORT, () => console.log(`RMS backend running at http://localhost:${PORT}`));

process.on('SIGINT', async () => {
  await pool.end();
  server.close(() => process.exit(0));
});
