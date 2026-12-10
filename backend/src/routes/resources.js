
const router = require('express').Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Controlled table/column definitions prevent user input
// from becoming SQL identifiers.
const resources = {
  categories: {
    table: 'categories',
    columns: ['name', 'description', 'is_active'],
    roles: ['admin']
  },

  menu: {
    table: 'menu_items',
    columns: ['category_id', 'name', 'description', 'price', 'is_available', 'image_url', 'badge', 'is_featured', 'is_deal', 'original_price', 'variants', 'modifiers'],
    roles: ['admin'],
    readRoles: ['admin', 'customer', 'employee', 'hr', 'finance']
  },

  tables: {
    table: 'restaurant_tables',
    columns: ['table_number', 'capacity', 'status', 'location'],
    roles: ['admin']
  },

  employees: {
    table: 'employees',
    columns: ['full_name', 'email', 'phone', 'job_title', 'salary', 'hire_date', 'status', 'shift'],
    roles: ['admin', 'hr']
  },

  attendance: {
    table: 'attendance',
    columns: ['employee_id', 'attendance_date', 'check_in', 'check_out', 'status', 'notes'],
    roles: ['admin', 'hr']
  },

  leave_requests: {
    table: 'leave_requests',
    columns: ['employee_id', 'leave_type', 'start_date', 'end_date', 'reason', 'status'],
    roles: ['admin', 'hr']
  },

  employee_shifts: {
    table: 'employee_shifts',
    columns: ['employee_id', 'shift_date', 'start_time', 'end_time', 'notes'],
    roles: ['admin', 'hr']
  },

  expenses: {
    table: 'expenses',
    columns: ['title', 'category', 'amount', 'expense_date', 'payment_method', 'notes'],
    roles: ['admin', 'finance']
  },

  suppliers: {
    table: 'suppliers',
    columns: ['name', 'contact_person', 'phone', 'email', 'address'],
    roles: ['admin']
  },

  inventory: {
    table: 'inventory_items',
    columns: ['name', 'unit', 'category', 'supplier', 'quantity', 'reorder_level', 'unit_cost', 'supplier_id'],
    roles: ['admin']
  },

  settings: {
    table: 'settings',
    columns: ['setting_key', 'setting_value'],
    roles: ['admin']
  }
};

// Create or update an attendance record
router.post('/attendance', authorize('admin', 'hr'), asyncHandler(async (req, res) => {
  const { employee_id, attendance_date, status } = req.body;

  const allowedStatuses = [
    'present',
    'absent',
    'late',
    'half_day',
    'leave'
  ];

  if (!employee_id || !attendance_date || !allowedStatuses.includes(status)) {
    return res.status(400).json({
      message: 'Valid employee, attendance date and status are required'
    });
  }

  const result = await pool.query(
    `INSERT INTO attendance
      (employee_id, attendance_date, status)
     VALUES ($1, $2, $3)
     ON CONFLICT (employee_id, attendance_date)
     DO UPDATE SET status = EXCLUDED.status
     RETURNING *`,
    [employee_id, attendance_date, status]
  );

  res.json({
    message: 'Attendance saved successfully',
    data: result.rows[0]
  });
}));

for (const [path, config] of Object.entries(resources)) {
  const allowed = authorize(...config.roles);
  const canRead = authorize(...(config.readRoles || config.roles));

  // Get all records
  router.get(`/${path}`, canRead, asyncHandler(async (_req, res) => {
    const result = await pool.query(
      `SELECT * FROM ${config.table} ORDER BY id DESC LIMIT 500`
    );

    res.json({ data: result.rows });
  }));

  // Add a record
  router.post(`/${path}`, allowed, asyncHandler(async (req, res) => {
    const keys = config.columns.filter(
      key => req.body[key] !== undefined
    );

    if (!keys.length) {
      return res.status(400).json({
        message: 'No valid fields supplied'
      });
    }

    const values = keys.map(key => req.body[key]);
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(',');

    const result = await pool.query(
      `INSERT INTO ${config.table} (${keys.join(',')})
       VALUES (${placeholders})
       RETURNING *`,
      values
    );

    res.status(201).json({
      message: 'Record created',
      data: result.rows[0]
    });
  }));

  // Update a record
  router.patch(`/${path}/:id`, allowed, asyncHandler(async (req, res) => {
    const keys = config.columns.filter(
      key => req.body[key] !== undefined
    );

    if (!keys.length) {
      return res.status(400).json({
        message: 'No valid fields supplied'
      });
    }

    const values = keys.map(key => req.body[key]);

    const assignments = keys.map(
      (key, i) => `${key}=$${i + 1}`
    ).join(',');

    values.push(req.params.id);

    const result = await pool.query(
      `UPDATE ${config.table}
       SET ${assignments}
       WHERE id=$${values.length}
       RETURNING *`,
      values
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        message: 'Record not found'
      });
    }

    res.json({
      message: 'Record updated',
      data: result.rows[0]
    });
  }));

  // Delete a record
  router.delete(`/${path}/:id`, allowed, asyncHandler(async (req, res) => {
    const result = await pool.query(
      `DELETE FROM ${config.table}
       WHERE id=$1
       RETURNING id`,
      [req.params.id]
    );

    if (!result.rows[0]) {
      return res.status(404).json({
        message: 'Record not found'
      });
    }

    res.json({
      message: 'Record deleted',
      id: result.rows[0].id
    });
  }));
}

// Weekly reports and analytics
router.get('/reports/overview', authorize('admin','finance','hr'), asyncHandler(async (_req, res) => {
  const result = await pool.query(`
    WITH days AS (
      SELECT generate_series(
        CURRENT_DATE - INTERVAL '6 days',
        CURRENT_DATE,
        INTERVAL '1 day'
      )::date AS day
    ),
    daily_sales AS (
      SELECT
        DATE(created_at) AS day,
        COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS order_count,
        COALESCE(
          SUM(total_amount) FILTER (WHERE status <> 'cancelled'),
          0
        )::numeric AS revenue
      FROM orders
      WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
        AND created_at < CURRENT_DATE + INTERVAL '1 day'
      GROUP BY DATE(created_at)
    ),
    weekly_orders AS (
      SELECT
        COUNT(*) FILTER (WHERE status <> 'cancelled')::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_orders,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_orders,
        COALESCE(
          SUM(total_amount) FILTER (WHERE status <> 'cancelled'),
          0
        )::numeric AS total_sales
      FROM orders
      WHERE created_at >= CURRENT_DATE - INTERVAL '6 days'
        AND created_at < CURRENT_DATE + INTERVAL '1 day'
    ),
    top_item AS (
      SELECT
        oi.item_name,
        SUM(oi.quantity)::int AS quantity_sold
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      WHERE o.created_at >= CURRENT_DATE - INTERVAL '6 days'
        AND o.created_at < CURRENT_DATE + INTERVAL '1 day'
        AND o.status <> 'cancelled'
      GROUP BY oi.item_name
      ORDER BY quantity_sold DESC, oi.item_name
      LIMIT 1
    )
    SELECT
      (SELECT total_orders FROM weekly_orders) AS total_orders,
      (SELECT completed_orders FROM weekly_orders) AS completed_orders,
      (SELECT cancelled_orders FROM weekly_orders) AS cancelled_orders,
      (SELECT total_sales FROM weekly_orders) AS total_sales,
      CASE
        WHEN (SELECT total_orders FROM weekly_orders) > 0
        THEN ROUND(
          (SELECT total_sales FROM weekly_orders) /
          (SELECT total_orders FROM weekly_orders), 2
        )
        ELSE 0
      END AS average_order,
      (SELECT item_name FROM top_item) AS top_selling_item,
      (SELECT quantity_sold FROM top_item) AS top_item_quantity,
      (
        SELECT COALESCE(
          json_agg(
            json_build_object(
              'day', TO_CHAR(days.day, 'Dy'),
              'date', days.day,
              'value', COALESCE(daily_sales.revenue, 0)
            )
            ORDER BY days.day
          ),
          '[]'::json
        )
        FROM days
        LEFT JOIN daily_sales ON daily_sales.day = days.day
      ) AS daily_sales
    FROM weekly_orders
  `);

  res.json({
    data: result.rows[0],
    operational: {
      completedOrders: result.rows[0].completed_orders,
      cancelledOrders: result.rows[0].cancelled_orders,
      preparationTime: null,
      customerFeedback: null
    }
  });
}));

// Sales report
router.get('/reports/sales', authorize('admin','finance'), asyncHandler(async (req, res) => {
  const from = req.query.from ||
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const to = req.query.to ||
    new Date().toISOString().slice(0, 10);

  const result = await pool.query(
    `SELECT DATE(created_at) AS date,
            COUNT(*)::int AS order_count,
            COALESCE(SUM(total_amount), 0)::numeric AS revenue
     FROM orders
     WHERE DATE(created_at) BETWEEN $1::date AND $2::date
       AND status <> 'cancelled'
     GROUP BY DATE(created_at)
     ORDER BY date`,
    [from, to]
  );

  res.json({
    from,
    to,
    data: result.rows
  });
}));

// Inventory stock adjustment
router.post('/inventory/:id/stock', authorize('admin'), asyncHandler(async (req, res) => {
  const change = Number(req.body.quantityChange);

  if (!Number.isFinite(change) || change === 0) {
    return res.status(400).json({
      message: 'quantityChange must be a non-zero number'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const item = await client.query(
      'SELECT * FROM inventory_items WHERE id=$1 FOR UPDATE',
      [req.params.id]
    );

    if (!item.rows[0]) {
      throw Object.assign(
        new Error('Inventory item not found'),
        { status: 404 }
      );
    }

    const nextQty = Number(item.rows[0].quantity) + change;

    if (nextQty < 0) {
      throw Object.assign(
        new Error('Stock cannot become negative'),
        { status: 400 }
      );
    }

    await client.query(
      'UPDATE inventory_items SET quantity=$1, updated_at=NOW() WHERE id=$2',
      [nextQty, req.params.id]
    );

    await client.query(
      `INSERT INTO stock_transactions
       (inventory_item_id, quantity_change, reason, created_by)
       VALUES ($1, $2, $3, $4)`,
      [
        req.params.id,
        change,
        req.body.reason || 'Manual adjustment',
        req.user.id
      ]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Stock updated',
      quantity: nextQty
    });

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}));

module.exports = router;
