const router = require('express').Router();
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', asyncHandler(async (req, res) => {
  const { status, date } = req.query;
  const values = [];
  let where = [];
  if (status) { values.push(status); where.push(`o.status=$${values.length}`); }
  if (date) { values.push(date); where.push(`DATE(o.created_at)=$${values.length}::date`); }
  if (req.user.role === 'customer') { values.push(req.user.id); where.push(`o.created_by=$${values.length}`); }
  const result = await pool.query(
    `SELECT o.*, t.table_number, u.full_name AS created_by_name
     FROM orders o
     LEFT JOIN restaurant_tables t ON t.id=o.table_id
     LEFT JOIN users u ON u.id=o.created_by
     ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
     ORDER BY o.created_at DESC LIMIT 200`, values
  );
  res.json({ data: result.rows });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const order = await pool.query(
    `SELECT o.*, t.table_number FROM orders o
     LEFT JOIN restaurant_tables t ON t.id=o.table_id WHERE o.id=$1`,
    [req.params.id]
  );
  if (!order.rows[0] || (req.user.role === 'customer' && String(order.rows[0].created_by) !== String(req.user.id))) return res.status(404).json({ message: 'Order not found' });
  const items = await pool.query(
    `SELECT oi.*, mi.name AS current_item_name FROM order_items oi
     LEFT JOIN menu_items mi ON mi.id=oi.menu_item_id WHERE oi.order_id=$1`,
    [req.params.id]
  );
  res.json({ ...order.rows[0], items: items.rows });
}));

router.post('/', asyncHandler(async (req, res) => {
  const { orderType='dine_in', tableId=null, customerName=null, customerPhone=null, notes=null, items } = req.body;
  if (!['admin','employee','customer','hr'].includes(req.user.role)) return res.status(403).json({ message: 'You cannot create orders.' });
  if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ message: 'At least one order item is required' });
  if (!['dine_in', 'takeaway', 'delivery'].includes(orderType)) return res.status(400).json({ message: 'Invalid order type' });
  if (orderType === 'dine_in' && !tableId) return res.status(400).json({ message: 'A table is required for dine-in orders' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (tableId) {
      const table = await client.query('SELECT id,status FROM restaurant_tables WHERE id=$1 FOR UPDATE', [tableId]);
      if (!table.rows[0]) throw Object.assign(new Error('Table not found'), { status: 404 });
      if (orderType === 'dine_in' && table.rows[0].status !== 'available') throw Object.assign(new Error('Table is not available'), { status: 409 });
    }

    let subtotal = 0;
    const prepared = [];
    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) throw Object.assign(new Error('Each item quantity must be a positive integer'), { status: 400 });
      const menu = await client.query('SELECT id,name,price,is_available FROM menu_items WHERE id=$1', [item.menuItemId]);
      if (!menu.rows[0] || !menu.rows[0].is_available) throw Object.assign(new Error(`Menu item ${item.menuItemId} is unavailable`), { status: 400 });
      const unitPrice = Number(menu.rows[0].price);
      subtotal += unitPrice * quantity;
      prepared.push({ menuItemId: menu.rows[0].id, name: menu.rows[0].name, quantity, unitPrice, notes: item.notes || null });
    }
   const tax = Number(req.body.taxAmount ?? 0);
const discount = Number(req.body.discountAmount ?? 0);

if (!Number.isFinite(tax) || !Number.isFinite(discount) || tax < 0 || discount < 0 || discount > subtotal) {
  throw Object.assign(new Error('Invalid tax or discount amount'), { status: 400 });
}

const total = subtotal + tax - discount;
    const total = subtotal + tax - discount;
    const orderNumber = `ORD-${Date.now()}`;

    const created = await client.query(
      `INSERT INTO orders (order_number,order_type,table_id,customer_name,customer_phone,subtotal,tax_amount,discount_amount,total_amount,status,payment_status,notes,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending','unpaid',$10,$11) RETURNING *`,
      [orderNumber,orderType,tableId,customerName || req.user.name || null,customerPhone,subtotal,tax,discount,total,notes,req.user.id]
    );
    for (const item of prepared) {
      await client.query(
        `INSERT INTO order_items (order_id,menu_item_id,item_name,quantity,unit_price,line_total,notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [created.rows[0].id,item.menuItemId,item.name,item.quantity,item.unitPrice,item.quantity*item.unitPrice,item.notes]
      );
    }
    if (orderType === 'dine_in' && tableId) await client.query("UPDATE restaurant_tables SET status='occupied' WHERE id=$1", [tableId]);
    await client.query('COMMIT');
    res.status(201).json({ message: 'Order created', order: created.rows[0], items: prepared });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}));

router.patch('/:id/status', authorize('admin','hr'), asyncHandler(async (req, res) => {
  const allowed = ['pending','confirmed','preparing','ready','out_for_delivery','completed','cancelled'];
  const { status } = req.body;
  if (!allowed.includes(status)) return res.status(400).json({ message: 'Invalid order status' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const updated = await client.query('UPDATE orders SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *', [status, req.params.id]);
    if (!updated.rows[0]) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'Order not found' }); }
    await client.query('INSERT INTO order_status_history(order_id,status,note) VALUES($1,$2,$3)', [req.params.id, status, `Updated by ${req.user.role}`]);
    if (['completed','cancelled'].includes(status) && updated.rows[0].table_id) {
      await client.query("UPDATE restaurant_tables SET status='available' WHERE id=$1", [updated.rows[0].table_id]);
    }
    await client.query('COMMIT');
    res.json({ message: 'Order status updated', order: updated.rows[0] });
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}));

router.patch('/:id/payment', authorize('admin','finance'), asyncHandler(async (req, res) => {
  const { paymentStatus, paymentMethod } = req.body;
  if (!['unpaid','paid','refunded'].includes(paymentStatus)) return res.status(400).json({ message: 'Invalid payment status' });
  const result = await pool.query(
    'UPDATE orders SET payment_status=$1,payment_method=$2,updated_at=NOW() WHERE id=$3 RETURNING *',
    [paymentStatus,paymentMethod || null,req.params.id]
  );
  if (!result.rows[0]) return res.status(404).json({ message: 'Order not found' });
  res.json({ message: 'Payment updated', order: result.rows[0] });
}));

module.exports = router;
