require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../src/config/db');

const DEMO_USERS = [
  { name: 'Sana Iqbal', email: 'hr@rms.local', role: 'hr', password: 'HrDemo123!' },
  { name: 'Usman Tariq', email: 'finance@rms.local', role: 'finance', password: 'FinanceDemo123!' },
  { name: 'Bilal Ahmed', email: 'employee@rms.local', role: 'employee', password: 'EmployeeDemo123!' },
  { name: 'Hamza Ali', email: 'customer@rms.local', role: 'customer', password: 'CustomerDemo123!' }
];

const EMPLOYEES = [
  { name: 'Bilal Ahmed', email: 'employee@rms.local', phone: '0301-2345678', job: 'Floor Supervisor', salary: 95000, hire: '2023-03-15', shift: 'Morning', login: true },
  { name: 'Ayesha Khan', email: 'ayesha.khan@rms.local', phone: '0302-3456789', job: 'Head Waitress', salary: 62000, hire: '2023-07-01', shift: 'Evening' },
  { name: 'Muhammad Faisal', email: 'faisal.chef@rms.local', phone: '0303-4567890', job: 'Head Chef', salary: 140000, hire: '2022-11-10', shift: 'Morning' },
  { name: 'Sadia Noor', email: 'sadia.noor@rms.local', phone: '0304-5678901', job: 'Cashier', salary: 55000, hire: '2024-01-20', shift: 'Evening' },
  { name: 'Ali Raza', email: 'ali.raza@rms.local', phone: '0305-6789012', job: 'Delivery Rider', salary: 48000, hire: '2024-05-05', shift: 'Night' },
  { name: 'Fatima Sheikh', email: 'fatima.sheikh@rms.local', phone: '0306-7890123', job: 'Waitress', salary: 50000, hire: '2024-09-12', shift: 'Morning' },
  { name: 'Hassan Javed', email: 'hassan.javed@rms.local', phone: '0307-8901234', job: 'Kitchen Assistant', salary: 45000, hire: '2025-02-01', shift: 'Evening' },
  { name: 'Zainab Malik', email: 'zainab.malik@rms.local', phone: '0308-9012345', job: 'Duty Manager', salary: 110000, hire: '2023-04-18', shift: 'Night' }
];

const TABLES = [
  ['T-01', 2, 'Window Side'], ['T-02', 4, 'Main Hall'], ['T-03', 4, 'Main Hall'],
  ['T-04', 6, 'Family Corner'], ['T-05', 2, 'Garden View'], ['T-06', 8, 'Private Room'],
  ['T-07', 4, 'Main Hall'], ['T-08', 6, 'Rooftop']
];

const SETTINGS = [
  ['restaurant_name', 'Spice Route Restaurant'],
  ['contact_email', 'info@spiceroute.pk'],
  ['contact_phone', '+92 42 3577 8899'],
  ['currency', 'PKR'],
  ['tax_rate', '5']
];

const INVENTORY = [
  ['Chicken', 'kg', 'Meat & Poultry', 'Al-Madina Traders', 24, 10, 620],
  ['Beef', 'kg', 'Meat & Poultry', 'Al-Madina Traders', 12, 8, 1450],
  ['Mozzarella Cheese', 'kg', 'Dairy', 'Fresh Dairy Co.', 3, 5, 2150],
  ['Burger Buns', 'pcs', 'Bakery', 'Golden Crust Bakery', 80, 40, 35],
  ['Cooking Oil', 'litre', 'Groceries', 'Metro Wholesale', 6, 10, 540],
  ['Basmati Rice', 'kg', 'Groceries', 'Metro Wholesale', 65, 25, 380],
  ['Tomatoes', 'kg', 'Produce', 'Sabzi Mandi Fresh', 14, 10, 160],
  ['Onions', 'kg', 'Produce', 'Sabzi Mandi Fresh', 30, 15, 120],
  ['Potatoes', 'kg', 'Produce', 'Sabzi Mandi Fresh', 8, 10, 110],
  ['Milk', 'litre', 'Dairy', 'Fresh Dairy Co.', 24, 15, 280],
  ['Soft Drinks (Assorted)', 'crate', 'Beverages', 'Pepsi Distributor', 7, 4, 1150],
  ['Flour', 'kg', 'Groceries', 'Metro Wholesale', 0, 10, 145]
];

const EXPENSES = [
  [0, 'Fresh produce purchase', 'Supplies', 18500, 'cash'],
  [1, 'Electricity bill - September', 'Utilities', 42500, 'bank'],
  [2, 'Kitchen equipment servicing', 'Maintenance', 12000, 'card'],
  [3, 'Monthly restaurant rent', 'Rent', 250000, 'bank'],
  [5, 'Staff salary advance', 'Salary', 35000, 'cash'],
  [6, 'Dairy and cheese restock', 'Supplies', 26800, 'cash'],
  [8, 'Internet and phone bill', 'Utilities', 8500, 'bank'],
  [10, 'Dining area deep cleaning', 'Maintenance', 7500, 'cash'],
  [12, 'Gas cylinder refill', 'Utilities', 32000, 'cash'],
  [15, 'Packaging materials', 'Supplies', 15600, 'card'],
  [18, 'Staff uniforms', 'Other', 24000, 'card'],
  [21, 'Pest control service', 'Maintenance', 9000, 'cash'],
  [25, 'Marketing - social media ads', 'Other', 20000, 'card'],
  [28, 'Water filtration maintenance', 'Maintenance', 6500, 'cash']
];

const BASKETS = [
  [['Chicken Biryani', 2], ['7UP', 2]],
  [['Chicken Biryani', 1], ['Garlic Naan', 2], ['Raita', 1]],
  [['Crispy Zinger Burger', 1], ['Classic French Fries', 1], ['Pepsi', 1]],
  [['Chicken Fajita Pizza', 1], ['Garlic Naan', 1], ['Coca-Cola', 2]],
  [['Beef Seekh Kebab (2 pcs)', 1], ['Chicken Biryani', 1], ['Fresh Salad', 1]],
  [['Family Feast', 1], ['Mineral Water', 2]],
  [['Chicken Karahi', 1], ['Tandoori Roti', 4], ['Raita', 2]],
  [['Double Cheese Burger', 2], ['Loaded Cheese Fries', 1], ['Chocolate Shake', 1]],
  [['Chicken Biryani', 1], ['Malai Boti', 1], ['Roghni Naan', 2]]
];

const TODAY_ORDERS = [
  { type: 'takeaway', status: 'completed', time: '09:10', kind: 'guest', payment: 'cash' },
  { type: 'dine_in', status: 'completed', time: '09:45', table: 'T-03', kind: 'walkin', payment: 'card' },
  { type: 'dine_in', status: 'preparing', time: '10:15', table: 'T-02', kind: 'walkin', assigned: true },
  { type: 'delivery', status: 'ready', time: '10:50', kind: 'guest', assigned: true },
  { type: 'delivery', status: 'out_for_delivery', time: '11:20', kind: 'guest', assigned: true },
  { type: 'takeaway', status: 'confirmed', time: '11:55', kind: 'customer' },
  { type: 'takeaway', status: 'pending', time: '12:30', kind: 'guest' },
  { type: 'takeaway', status: 'pending', time: '13:05', kind: 'customer' }
];

const PAST_TYPES = ['dine_in', 'takeaway', 'delivery', 'takeaway', 'delivery', 'dine_in'];
const PAST_TIMES = ['12:15', '13:20', '14:10', '18:30', '19:45', '21:00'];
const OLDER_OFFSETS = [8, 10, 12, 15, 18, 20];
const GUESTS = [
  ['Imran Qureshi', '0321-4455667', 'House 12, Street 5, DHA Phase 2, Lahore'],
  ['Nadia Rehman', '0333-8899001', 'Flat 4B, Gulberg Heights, Main Boulevard, Lahore'],
  ['Saad Hussain', '0345-1122334', 'Plot 27, Johar Town Block G, Lahore'],
  ['Mariam Butt', '0300-7766554', 'House 8, Model Town Link Road, Lahore'],
  ['Kashif Mehmood', '0312-3344556', 'Shop 3, Liberty Market, Gulberg III, Lahore']
];

const STEPS = {
  pending: ['pending'],
  confirmed: ['pending', 'confirmed'],
  preparing: ['pending', 'confirmed', 'preparing'],
  ready: ['pending', 'confirmed', 'preparing', 'ready'],
  out_for_delivery: ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'],
  completed: ['pending', 'confirmed', 'preparing', 'ready', 'completed'],
  cancelled: ['pending', 'cancelled']
};
const STEP_NOTES = {
  pending: 'Order placed',
  confirmed: 'Order confirmed',
  preparing: 'Kitchen is preparing the order',
  ready: 'Order is ready',
  out_for_delivery: 'Rider picked up the order',
  completed: 'Order completed',
  cancelled: 'Order cancelled'
};
const STEP_MINUTES = { pending: 0, confirmed: 8, preparing: 18, ready: 32, out_for_delivery: 42, completed: 58, cancelled: 25 };
const SHIFT_TIMES = { Morning: ['09:00', '17:00'], Evening: ['15:00', '23:00'], Night: ['23:00', '07:00'] };
const round = (n) => Math.round(n * 100) / 100;

(async () => {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS category VARCHAR(60)');
    await db.query('ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS supplier VARCHAR(120)');
    await db.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS seeded_demo BOOLEAN NOT NULL DEFAULT FALSE');
    await db.query('ALTER TABLE expenses ADD COLUMN IF NOT EXISTS seeded_demo BOOLEAN NOT NULL DEFAULT FALSE');

    const hashed = {};
    for (const user of DEMO_USERS) hashed[user.email] = await bcrypt.hash(user.password, 10);

    await db.query('DELETE FROM orders WHERE seeded_demo');
    await db.query('DELETE FROM expenses WHERE seeded_demo');
    await db.query('DELETE FROM employees WHERE email = ANY($1)', [EMPLOYEES.map((e) => e.email)]);

    const userMap = {};
    for (const user of DEMO_USERS) {
      const { rows } = await db.query(
        `INSERT INTO users (full_name,email,password_hash,role,is_active)
         VALUES ($1,$2,$3,$4,TRUE)
         ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name, password_hash=EXCLUDED.password_hash, role=EXCLUDED.role, is_active=TRUE
         RETURNING id`,
        [user.name, user.email, hashed[user.email], user.role]
      );
      userMap[user.email] = rows[0].id;
    }
    const admin = await db.query("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1");
    const adminId = admin.rows[0] ? admin.rows[0].id : null;

    const employeeMap = {};
    for (const emp of EMPLOYEES) {
      const { rows } = await db.query(
        `INSERT INTO employees (user_id,full_name,email,phone,job_title,salary,hire_date,status,shift)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'active',$8) RETURNING id`,
        [emp.login ? userMap[emp.email] : null, emp.name, emp.email, emp.phone, emp.job, emp.salary, emp.hire, emp.shift]
      );
      employeeMap[emp.email] = rows[0].id;
    }
    const demoEmployeeId = employeeMap['employee@rms.local'];

    for (const [number, capacity, location] of TABLES) {
      await db.query(
        `INSERT INTO restaurant_tables (table_number,capacity,location)
         VALUES ($1,$2,$3)
         ON CONFLICT (table_number) DO UPDATE SET capacity=EXCLUDED.capacity, location=EXCLUDED.location`,
        [number, capacity, location]
      );
    }
    const tables = await db.query('SELECT id, table_number FROM restaurant_tables');
    const tableMap = Object.fromEntries(tables.rows.map((t) => [t.table_number, t.id]));

    for (const [key, value] of SETTINGS) {
      await db.query(
        `INSERT INTO settings (setting_key,setting_value) VALUES ($1,$2)
         ON CONFLICT (setting_key) DO UPDATE SET setting_value=EXCLUDED.setting_value`,
        [key, value]
      );
    }

    for (const [name, unit, category, supplier, quantity, reorder, unitCost] of INVENTORY) {
      const updated = await db.query(
        `UPDATE inventory_items SET category=$2, supplier=$3, unit=$4, quantity=$5, reorder_level=$6, unit_cost=$7, updated_at=NOW() WHERE name=$1`,
        [name, category, supplier, unit, quantity, reorder, unitCost]
      );
      if (updated.rowCount === 0) {
        await db.query(
          `INSERT INTO inventory_items (name,unit,category,supplier,quantity,reorder_level,unit_cost)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [name, unit, category, supplier, quantity, reorder, unitCost]
        );
      }
    }

    const menu = await db.query('SELECT id,name,price FROM menu_items WHERE is_available');
    const menuMap = new Map(menu.rows.map((m) => [m.name, m]));
    const fallbackItem = menu.rows[0];

    const todayRow = await db.query("SELECT to_char(CURRENT_DATE,'YYYY-MM-DD') AS iso, EXTRACT(YEAR FROM CURRENT_DATE)::int AS year");
    const todayIso = todayRow.rows[0].iso;
    const year = todayRow.rows[0].year;

    const isoDate = (offset) => {
      const d = new Date(`${todayIso}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - offset);
      return d.toISOString().slice(0, 10).replaceAll('-', '');
    };

    let seq = 0;
    let trackingSeq = 0;

    async function addOrder({ offset, time, type, status, tableNumber, kind, assigned, customerIndex }) {
      seq += 1;
      const basket = BASKETS[(offset + seq) % BASKETS.length];
      const items = basket.map(([name, qty]) => {
        const item = menuMap.get(name) || fallbackItem;
        return { id: item.id, name: item.name, price: Number(item.price), qty, line: round(Number(item.price) * qty) };
      });
      const subtotal = round(items.reduce((sum, it) => sum + it.line, 0));
      const discount = items.some((it) => it.name === 'Family Feast') ? round(subtotal * 0.1) : 0;
      const tax = round(subtotal * 0.05);
      const total = round(subtotal + tax - discount);

      let customerName = null;
      let customerPhone = null;
      let address = null;
      let createdBy = null;
      if (kind === 'customer') {
        customerName = 'Hamza Ali';
        customerPhone = '0300-1234567';
        address = 'House 21, Street 3, Cavalry Ground, Lahore';
        createdBy = userMap['customer@rms.local'];
      } else if (kind === 'guest') {
        const guest = GUESTS[customerIndex % GUESTS.length];
        customerName = guest[0];
        customerPhone = guest[1];
        address = guest[2];
      } else {
        customerName = 'Walk-in Guest';
        createdBy = adminId;
      }

      const isDelivery = type === 'delivery';
      const trackingId = isDelivery ? `RMS-${year}-${String(900001 + (++trackingSeq)).padStart(6, '0')}` : null;
      const token = isDelivery ? crypto.randomBytes(24).toString('hex') : null;
      const estimated = isDelivery ? 30 + ((seq % 4) * 5) : null;
      const paymentMethod = status === 'completed' ? ['cash', 'card', 'jazzcash', 'easypaisa'][seq % 4] : null;
      const paymentStatus = status === 'completed' ? 'paid' : (status === 'cancelled' && seq % 2 === 0 ? 'refunded' : 'unpaid');
      const orderNumber = `ORD-${isoDate(offset)}-${String((seq % 900) + 1).padStart(3, '0')}`;

      const confirmedExpr = status === 'pending'
        ? 'NULL'
        : "(CURRENT_DATE - $18::int + $19::time + interval '5 minutes')";
      const { rows } = await db.query(
        `INSERT INTO orders (order_number,order_type,table_id,customer_name,customer_phone,guest_email,
           delivery_address,subtotal,tax_amount,discount_amount,total_amount,status,payment_status,
           payment_method,created_by,assigned_employee_id,tracking_id,confirmation_token,confirmed_at,
           estimated_minutes,seeded_demo,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,NULL,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,
           ${confirmedExpr},
           $20,TRUE,(CURRENT_DATE - $18::int + $19::time),(CURRENT_DATE - $18::int + $19::time))
         RETURNING id`,
        [orderNumber, type, tableNumber ? tableMap[tableNumber] : null, customerName, customerPhone,
          address, subtotal, tax, discount, total, status, paymentStatus, paymentMethod, createdBy,
          assigned ? demoEmployeeId : null, trackingId, token, offset, time, estimated]
      );
      const orderId = rows[0].id;

      for (const item of items) {
        await db.query(
          `INSERT INTO order_items (order_id,menu_item_id,item_name,quantity,unit_price,line_total)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [orderId, item.id, item.name, item.qty, item.price, item.line]
        );
      }

      const steps = status === 'completed' && isDelivery
        ? ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed']
        : STEPS[status];
      for (const step of steps) {
        await db.query(
          `INSERT INTO order_status_history (order_id,status,note,created_at)
           VALUES ($1,$2,$3,(CURRENT_DATE - $4::int + $5::time + ($6::int * interval '1 minute')))`,
          [orderId, step, STEP_NOTES[step], offset, time, STEP_MINUTES[step]]
        );
      }
    }

    const todayOffset = 0;
    for (let i = 0; i < TODAY_ORDERS.length; i += 1) {
      const spec = TODAY_ORDERS[i];
      await addOrder({
        offset: todayOffset,
        time: spec.time,
        type: spec.type,
        status: spec.status,
        tableNumber: spec.table,
        kind: spec.kind,
        assigned: Boolean(spec.assigned),
        customerIndex: i
      });
    }

    for (let offset = 1; offset <= 6; offset += 1) {
      for (let i = 0; i < 6; i += 1) {
        let status = 'completed';
        if ((offset === 3 && i === 2) || (offset === 5 && i === 4)) status = 'cancelled';
        const type = PAST_TYPES[i];
        const isCustomerOrder = (offset === 1 && i === 1) || (offset === 2 && i === 2) || (offset === 4 && i === 1);
        await addOrder({
          offset,
          time: PAST_TIMES[i],
          type,
          status,
          tableNumber: type === 'dine_in' ? ['T-04', 'T-05', 'T-06'][i % 3] : null,
          kind: isCustomerOrder ? 'customer' : 'guest',
          assigned: (offset === 1 && i === 0) || (offset === 2 && i === 1),
          customerIndex: offset + i
        });
      }
    }

    for (const offset of OLDER_OFFSETS) {
      await addOrder({
        offset,
        time: offset % 2 === 0 ? '13:00' : '19:15',
        type: offset % 2 === 0 ? 'takeaway' : 'delivery',
        status: 'completed',
        tableNumber: null,
        kind: 'guest',
        assigned: false,
        customerIndex: offset
      });
    }

    const todayStatuses = [
      ['present', '09:05', null, 'On time'],
      ['present', '08:58', '17:02', 'On time'],
      ['late', '09:26', '17:10', 'Traffic delay'],
      ['present', '09:00', '17:00', null],
      ['present', '08:50', '17:05', null],
      ['absent', null, null, 'No show']
    ];
    for (let i = 0; i < EMPLOYEES.length; i += 1) {
      const employeeId = employeeMap[EMPLOYEES[i].email];
      if (i < todayStatuses.length) {
        const [status, checkIn, checkOut, notes] = todayStatuses[i];
        await db.query(
          `INSERT INTO attendance (employee_id,attendance_date,check_in,check_out,status,notes)
           VALUES ($1,CURRENT_DATE,$2,$3,$4,$5)`,
          [employeeId, checkIn, checkOut, status, notes]
        );
      }
      for (let offset = 1; offset <= 10; offset += 1) {
        let status = 'present';
        if ((i + offset) % 7 === 0) status = 'absent';
        else if ((i + offset) % 5 === 0) status = 'late';
        else if (i === 6 && offset === 2) status = 'leave';
        await db.query(
          `INSERT INTO attendance (employee_id,attendance_date,check_in,check_out,status,notes)
           VALUES ($1,CURRENT_DATE - $2::int,$3::time,$4::time,$5,$6)
           ON CONFLICT (employee_id,attendance_date) DO NOTHING`,
          [employeeId, offset,
            status === 'present' ? '09:00' : status === 'late' ? '09:20' : null,
            status === 'absent' || status === 'leave' ? null : '17:00',
            status, status === 'leave' ? 'Approved sick leave' : null]
        );
      }
    }

    const leaves = [
      [0, 'Sick Leave', 1, 2, 'Fever and flu symptoms', 'pending'],
      [1, 'Annual Leave', 5, 9, 'Family vacation', 'approved'],
      [2, 'Casual Leave', -3, -2, 'Personal matters', 'approved'],
      [3, 'Casual Leave', 2, 2, 'Bank appointment', 'pending'],
      [4, 'Annual Leave', 1, 4, 'Travel plans', 'rejected'],
      [5, 'Sick Leave', -1, 0, 'Medical checkup', 'approved'],
      [6, 'Emergency Leave', 3, 4, 'Family emergency', 'pending']
    ];
    for (const [index, type, start, end, reason, status] of leaves) {
      await db.query(
        `INSERT INTO leave_requests (employee_id,leave_type,start_date,end_date,reason,status,reviewed_at)
         VALUES ($1,$2,CURRENT_DATE + $3::int,CURRENT_DATE + $4::int,$5,$6,$7)`,
        [employeeMap[EMPLOYEES[index].email], type, start, end, reason, status,
          status === 'pending' ? null : new Date()]
      );
    }

    for (let i = 0; i < 6; i += 1) {
      const [start, end] = i === 0 ? ['16:00', '22:00'] : SHIFT_TIMES[EMPLOYEES[i].shift];
      const label = i === 0 ? 'Evening' : EMPLOYEES[i].shift;
      for (let offset = 0; offset <= 4; offset += 1) {
        if (i !== 0 && offset === 0) continue;
        await db.query(
          `INSERT INTO employee_shifts (employee_id,shift_date,start_time,end_time,notes)
           VALUES ($1,CURRENT_DATE + $2::int,$3::time,$4::time,$5)`,
          [employeeMap[EMPLOYEES[i].email], offset, start, end, `${label} shift`]
        );
      }
    }

    for (const [offset, title, category, amount, method] of EXPENSES) {
      await db.query(
        `INSERT INTO expenses (title,category,amount,expense_date,payment_method,seeded_demo)
         VALUES ($1,$2,$3,CURRENT_DATE - $4::int,$5,TRUE)`,
        [title, category, amount, offset, method]
      );
    }

    const activeTables = await db.query(
      `SELECT DISTINCT table_id FROM orders WHERE seeded_demo AND status NOT IN ('completed','cancelled') AND table_id IS NOT NULL`
    );
    await db.query("UPDATE restaurant_tables SET status='available'");
    if (activeTables.rows.length) {
      await db.query('UPDATE restaurant_tables SET status=$1 WHERE id = ANY($2)', ['occupied', activeTables.rows.map((r) => r.table_id)]);
    }
    await db.query("UPDATE restaurant_tables SET status='reserved' WHERE table_number='T-07'");

    await db.query('COMMIT');

    const counts = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM orders WHERE seeded_demo) AS orders,
         (SELECT COUNT(*)::int FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.seeded_demo) AS order_items,
         (SELECT COUNT(*)::int FROM employees WHERE email = ANY($1)) AS employees,
         (SELECT COUNT(*)::int FROM expenses WHERE seeded_demo) AS expenses`,
      [EMPLOYEES.map((e) => e.email)]
    );
    console.log('Demo seed complete:', counts.rows[0]);
    console.log('Logins: admin@rms.local/@Shah5367, hr@rms.local/HrDemo123!, finance@rms.local/FinanceDemo123!, employee@rms.local/EmployeeDemo123!, customer@rms.local/CustomerDemo123!');
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Demo seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    db.release();
    await pool.end();
  }
})();
