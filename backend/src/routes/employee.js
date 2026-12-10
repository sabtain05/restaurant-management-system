const router = require('express').Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('employee'));

// Every employee login is linked to an employees-table record automatically.
async function getEmployee(user) {
  const result = await pool.query(
    `INSERT INTO employees (user_id, full_name, email)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET user_id = COALESCE(employees.user_id, EXCLUDED.user_id),
           full_name = EXCLUDED.full_name
     RETURNING id, user_id, full_name, email, phone, job_title, hire_date, status, shift`,
    [user.id, user.name || 'Restaurant Employee', user.email]
  );
  return result.rows[0];
}

async function getOrderRows(whereSql, values) {
  const result = await pool.query(
    `SELECT o.id, o.order_number, o.order_type, o.customer_name,
            o.status, o.total_amount, o.created_at, t.table_number,
            COALESCE(json_agg(json_build_object(
              'item_name', oi.item_name, 'quantity', oi.quantity, 'unit_price', oi.unit_price, 'line_total', oi.line_total, 'notes', oi.notes, 'customizations', oi.customizations
            )) FILTER (WHERE oi.id IS NOT NULL), '[]'::json) AS items
     FROM orders o
     LEFT JOIN restaurant_tables t ON t.id = o.table_id
     LEFT JOIN order_items oi ON oi.order_id = o.id
     WHERE ${whereSql}
     GROUP BY o.id, t.table_number
     ORDER BY o.created_at DESC LIMIT 200`,
    values
  );
  return result.rows;
}

router.get('/dashboard', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const [attendance, leaves, orders, shifts] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) FILTER (WHERE status IN ('present','late','half_day'))::int AS days_present,
              COUNT(*) FILTER (WHERE status = 'absent')::int AS days_absent
       FROM attendance
       WHERE employee_id = $1
         AND attendance_date >= DATE_TRUNC('month', CURRENT_DATE)::date
         AND attendance_date <= CURRENT_DATE`, [employee.id]
    ),
    pool.query("SELECT COUNT(*)::int AS count FROM leave_requests WHERE employee_id=$1 AND status='pending'", [employee.id]),
    pool.query("SELECT COUNT(*)::int AS count FROM orders WHERE assigned_employee_id=$1 AND status NOT IN ('completed','cancelled')", [employee.id]),
    pool.query(
      `SELECT id, shift_date, start_time, end_time, notes
       FROM employee_shifts
       WHERE employee_id=$1 AND shift_date >= CURRENT_DATE
       ORDER BY shift_date, start_time LIMIT 1`, [employee.id]
    )
  ]);
  res.json({
    attendance: attendance.rows[0],
    pendingLeaves: leaves.rows[0].count,
    activeOrders: orders.rows[0].count,
    nextShift: shifts.rows[0] || null,
    employee
  });
}));

router.get('/profile', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  res.json({ data: employee });
}));

router.patch('/profile', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const fullName = String(req.body.full_name || '').trim();
  const phone = req.body.phone == null ? null : String(req.body.phone).trim();
  if (fullName.length < 2 || fullName.length > 120) {
    return res.status(400).json({ message: 'Enter a valid full name (2–120 characters).' });
  }
  const result = await pool.query(
    `UPDATE employees SET full_name=$1, phone=$2 WHERE id=$3
     RETURNING id, user_id, full_name, email, phone, job_title, hire_date, status, shift`,
    [fullName, phone, employee.id]
  );
  await pool.query('UPDATE users SET full_name=$1 WHERE id=$2', [fullName, req.user.id]);
  res.json({ message: 'Profile updated successfully.', data: result.rows[0] });
}));

router.get('/attendance', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const [rows, today] = await Promise.all([
    pool.query('SELECT * FROM attendance WHERE employee_id=$1 ORDER BY attendance_date DESC LIMIT 100', [employee.id]),
    pool.query('SELECT * FROM attendance WHERE employee_id=$1 AND attendance_date=CURRENT_DATE', [employee.id])
  ]);
  res.json({ data: rows.rows, today: today.rows[0] || null });
}));

router.post('/attendance/check-in', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const result = await pool.query(
    `INSERT INTO attendance (employee_id, attendance_date, check_in, status)
     VALUES ($1, CURRENT_DATE, LOCALTIME, 'present')
     ON CONFLICT (employee_id, attendance_date)
     DO UPDATE SET check_in=COALESCE(attendance.check_in, LOCALTIME)
     RETURNING *`, [employee.id]
  );
  res.json({ message: 'Check-in recorded.', data: result.rows[0] });
}));

router.post('/attendance/check-out', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const result = await pool.query(
    `UPDATE attendance SET check_out=LOCALTIME
     WHERE employee_id=$1 AND attendance_date=CURRENT_DATE
       AND check_in IS NOT NULL AND check_out IS NULL
     RETURNING *`, [employee.id]
  );
  if (!result.rows[0]) return res.status(400).json({ message: 'Please check in first. You may already have checked out.' });
  res.json({ message: 'Check-out recorded.', data: result.rows[0] });
}));

router.get('/shifts', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const result = await pool.query(
    `SELECT id, shift_date, start_time, end_time, notes
     FROM employee_shifts WHERE employee_id=$1 AND shift_date >= CURRENT_DATE
     ORDER BY shift_date, start_time`, [employee.id]
  );
  res.json({ data: result.rows, regularShift: employee.shift || null });
}));

router.get('/orders', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  res.json({ data: await getOrderRows('o.assigned_employee_id=$1', [employee.id]) });
}));

router.get('/orders/available', asyncHandler(async (_req, res) => {
  res.json({ data: await getOrderRows("o.assigned_employee_id IS NULL AND o.status IN ('pending','confirmed') AND (o.confirmation_token IS NULL OR o.tracking_id IS NOT NULL)", []) });
}));

router.post('/orders/:id/claim', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const result = await pool.query(
    `UPDATE orders SET assigned_employee_id=$1, updated_at=NOW()
     WHERE id=$2 AND assigned_employee_id IS NULL AND status IN ('pending','confirmed') AND (confirmation_token IS NULL OR tracking_id IS NOT NULL)
     RETURNING id, order_number`, [employee.id, req.params.id]
  );
  if (!result.rows[0]) return res.status(409).json({ message: 'This order is no longer available to claim.' });
  res.json({ message: `Order ${result.rows[0].order_number} assigned to you.` });
}));

router.patch('/orders/:id/status', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const allowed = ['confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'];
  const { status } = req.body;
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid order status.' });
  const result = await pool.query(
    `UPDATE orders SET status=$1, updated_at=NOW()
     WHERE id=$2 AND assigned_employee_id=$3
     RETURNING id, order_number, status, table_id`, [status, req.params.id, employee.id]
  );
  if (!result.rows[0]) return res.status(404).json({ message: 'Assigned order not found.' });
  await pool.query('INSERT INTO order_status_history(order_id,status,note) VALUES($1,$2,$3)', [req.params.id, status, 'Updated by assigned employee']);
  if (status === 'completed' && result.rows[0].table_id) {
    await pool.query("UPDATE restaurant_tables SET status='available' WHERE id=$1", [result.rows[0].table_id]);
  }
  res.json({ message: 'Order status updated.', order: result.rows[0] });
}));

router.get('/leave-requests', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const result = await pool.query(
    'SELECT * FROM leave_requests WHERE employee_id=$1 ORDER BY created_at DESC', [employee.id]
  );
  res.json({ data: result.rows });
}));

router.post('/leave-requests', asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const { leave_type, start_date, end_date, reason } = req.body;
  if (!leave_type || !start_date || !end_date || !String(reason || '').trim()) {
    return res.status(400).json({ message: 'Leave type, dates and reason are required.' });
  }
  if (new Date(`${end_date}T00:00:00`) < new Date(`${start_date}T00:00:00`)) {
    return res.status(400).json({ message: 'End date cannot be before start date.' });
  }
  const result = await pool.query(
    `INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, reason)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [employee.id, String(leave_type).slice(0, 40), start_date, end_date, String(reason).trim()]
  );
  res.status(201).json({ message: 'Leave request submitted.', data: result.rows[0] });
}));

module.exports = router;
