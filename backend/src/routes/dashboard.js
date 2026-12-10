const router = require('express').Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', asyncHandler(async (_req, res) => {
  const [sales, orders, tables, lowStock, recent] = await Promise.all([
    pool.query(`SELECT COALESCE(SUM(total_amount),0)::numeric AS total_sales
                FROM orders WHERE status <> 'cancelled' AND DATE(created_at)=CURRENT_DATE`),
    pool.query(`SELECT COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE status='pending')::int AS pending_orders,
                COUNT(*) FILTER (WHERE status='preparing')::int AS preparing_orders,
                COUNT(*) FILTER (WHERE status='completed')::int AS completed_orders
                FROM orders WHERE DATE(created_at)=CURRENT_DATE`),
    pool.query(`SELECT COUNT(*)::int AS total_tables,
                COUNT(*) FILTER (WHERE status='available')::int AS available_tables,
                COUNT(*) FILTER (WHERE status='occupied')::int AS occupied_tables
                FROM restaurant_tables`),
    pool.query(`SELECT COUNT(*)::int AS low_stock_items FROM inventory_items
                WHERE quantity <= reorder_level`),
    pool.query(`SELECT id, order_number, order_type, status, total_amount, created_at
                FROM orders ORDER BY created_at DESC LIMIT 8`)
  ]);
  res.json({
    todaySales: Number(sales.rows[0].total_sales),
    todayOrders: orders.rows[0],
    tables: tables.rows[0],
    lowStockItems: lowStock.rows[0].low_stock_items,
    recentOrders: recent.rows
  });
}));

router.get('/sales', asyncHandler(async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 90);
  const result = await pool.query(
    `SELECT DATE(created_at) AS date, COALESCE(SUM(total_amount),0)::numeric AS sales,
            COUNT(*)::int AS orders
     FROM orders
     WHERE created_at >= CURRENT_DATE - ($1::int - 1)
       AND status <> 'cancelled'
     GROUP BY DATE(created_at) ORDER BY date`,
    [days]
  );
  res.json({ data: result.rows });
}));

module.exports = router;
