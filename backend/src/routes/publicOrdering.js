const router = require('express').Router();
const crypto = require('crypto');
const pool = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

const makeTrackingId = async (client) => {
  const year = new Date().getFullYear();
  const result = await client.query("SELECT nextval(pg_get_serial_sequence('orders','id')) AS id");
  // The sequence value is consumed here and used as a globally unique reference component.
  return `RMS-${year}-${String(result.rows[0].id).padStart(6, '0')}`;
};

router.get('/menu', asyncHandler(async (_req, res) => {
  const result = await pool.query(`
    SELECT m.*, c.name AS category_name
    FROM menu_items m LEFT JOIN categories c ON c.id=m.category_id
    WHERE m.is_available=TRUE AND COALESCE(c.is_active,TRUE)=TRUE
    ORDER BY m.is_featured DESC, c.name, m.name`);
  res.json({ data: result.rows });
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const result = await pool.query(`SELECT id,name,description FROM categories WHERE is_active=TRUE ORDER BY name`);
  res.json({ data: result.rows });
}));

router.post('/orders', asyncHandler(async (req, res) => {
  const { customerName, customerPhone, email, deliveryAddress, mapsLink, notes, orderType='delivery', items } = req.body;
  if (!customerName?.trim() || !customerPhone?.trim() || !Array.isArray(items) || !items.length) return res.status(400).json({ message: 'Name, mobile number and at least one menu item are required.' });
  if (!['delivery','takeaway'].includes(orderType)) return res.status(400).json({ message: 'Choose home delivery or self pickup.' });
  if (orderType === 'delivery' && !deliveryAddress?.trim()) return res.status(400).json({ message: 'A complete delivery address is required.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let subtotal=0;
    const prepared=[];
    for (const line of items) {
      const qty=Number(line.quantity);
      if (!Number.isInteger(qty) || qty<1 || qty>30) throw Object.assign(new Error('Invalid item quantity.'),{status:400});
      const found=await client.query('SELECT id,name,price,is_available,variants,modifiers FROM menu_items WHERE id=$1 FOR SHARE',[line.menuItemId]);
      const item=found.rows[0];
      if (!item || !item.is_available) throw Object.assign(new Error('One of the selected menu items is unavailable.'),{status:409});
      let unit=Number(item.price);
      const chosenVariant=line.variant;
      if (chosenVariant) {
        const v=(item.variants||[]).find(x=>x.name===chosenVariant);
        if (!v) throw Object.assign(new Error(`Invalid size or portion for ${item.name}.`),{status:400});
        unit=Number(v.price);
      }
      const chosenMods=Array.isArray(line.modifiers)?line.modifiers:[];
      for (const modName of chosenMods) {
        const m=(item.modifiers||[]).find(x=>x.name===modName);
        if (!m) throw Object.assign(new Error(`Invalid add-on for ${item.name}.`),{status:400});
        unit+=Number(m.price);
      }
      subtotal+=unit*qty;
      prepared.push({id:item.id,name:item.name,quantity:qty,unitPrice:unit,variant:chosenVariant||null,modifiers:chosenMods});
    }
    const orderNumber=`GUEST-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const token=crypto.randomBytes(32).toString('hex');
    const inserted=await client.query(`INSERT INTO orders
      (order_number,order_type,customer_name,customer_phone,guest_email,delivery_address,maps_link,subtotal,total_amount,status,payment_status,payment_method,notes,confirmation_token)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$8,'pending','unpaid','cash_on_delivery',$9,$10) RETURNING id,order_number,order_type,customer_name,customer_phone,delivery_address,subtotal,total_amount,status,created_at`,
      [orderNumber,orderType,customerName.trim(),customerPhone.trim(),email?.trim()||null,deliveryAddress?.trim()||null,mapsLink?.trim()||null,subtotal,notes?.trim()||null,token]);
    const order=inserted.rows[0];
    for(const line of prepared) await client.query(`INSERT INTO order_items(order_id,menu_item_id,item_name,quantity,unit_price,line_total,notes,customizations)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,[order.id,line.id,line.name,line.quantity,line.unitPrice,line.quantity*line.unitPrice,[line.variant,line.modifiers.length?`Add-ons: ${line.modifiers.join(', ')}`:null].filter(Boolean).join(' · ')||null,JSON.stringify({variant:line.variant,modifiers:line.modifiers})]);
    await client.query(`INSERT INTO order_status_history(order_id,status,note) VALUES($1,'pending','Order submitted; awaiting customer confirmation')`,[order.id]);
    await client.query('COMMIT');
    res.status(201).json({message:'Order request created. Confirm it to receive your tracking ID.',order,confirmationToken:token,items:prepared,notification:{sent:false,reason:'WhatsApp or email service is not configured.'}});
  } catch(error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}));

router.post('/orders/:token/confirm', asyncHandler(async (req,res)=>{
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    const found=await client.query('SELECT * FROM orders WHERE confirmation_token=$1 FOR UPDATE',[req.params.token]);
    const order=found.rows[0];
    if(!order){await client.query('ROLLBACK');return res.status(404).json({message:'Order confirmation link is invalid or expired.'});}
    if(order.status==='cancelled'){await client.query('ROLLBACK');return res.status(409).json({message:'This order has been cancelled.'});}
    if(!order.tracking_id){
      const trackingId=await makeTrackingId(client);
      const updated=await client.query(`UPDATE orders SET status='confirmed',tracking_id=$1,confirmed_at=NOW(),updated_at=NOW() WHERE id=$2 RETURNING *`,[trackingId,order.id]);
      await client.query(`INSERT INTO order_status_history(order_id,status,note) VALUES($1,'confirmed','Customer confirmed the order')`,[order.id]);
      await client.query('COMMIT');
      return res.json({message:'Order confirmed successfully.',trackingId:updated.rows[0].tracking_id,status:updated.rows[0].status,notification:{sent:false,reason:'WhatsApp or email service is not configured.'}});
    }
    await client.query('COMMIT');
    res.json({message:'This order was already confirmed.',trackingId:order.tracking_id,status:order.status});
  } catch(error){await client.query('ROLLBACK');throw error;} finally{client.release();}
}));

router.post('/orders/:token/cancel', asyncHandler(async(req,res)=>{
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const found=await client.query('SELECT * FROM orders WHERE confirmation_token=$1 FOR UPDATE',[req.params.token]);
    const order=found.rows[0];
    if(!order){await client.query('ROLLBACK');return res.status(404).json({message:'Order confirmation link is invalid or expired.'});}
    if(order.tracking_id || order.status==='confirmed'){await client.query('ROLLBACK');return res.status(409).json({message:'A confirmed order cannot be cancelled from this link. Please contact the restaurant.'});}
    await client.query("UPDATE orders SET status='cancelled',updated_at=NOW() WHERE id=$1",[order.id]);
    await client.query("INSERT INTO order_status_history(order_id,status,note) VALUES($1,'cancelled','Customer cancelled before confirmation')",[order.id]);
    await client.query('COMMIT');
    res.json({message:'Order request cancelled.',status:'cancelled'});
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}));

router.post('/track', asyncHandler(async(req,res)=>{
  const {trackingId,customerPhone}=req.body;
  if(!trackingId?.trim()||!customerPhone?.trim()) return res.status(400).json({message:'Tracking ID and mobile number are required.'});
  const found=await pool.query(`SELECT id,tracking_id,order_number,order_type,customer_name,customer_phone,subtotal,total_amount,status,payment_status,payment_method,created_at,estimated_minutes
    FROM orders WHERE tracking_id=$1 AND regexp_replace(customer_phone,'\\D','','g')=regexp_replace($2,'\\D','','g')`,[trackingId.trim(),customerPhone.trim()]);
  if(!found.rows[0]) return res.status(404).json({message:'We could not find an order with those details.'});
  const order=found.rows[0];
  const [items,history]=await Promise.all([
    pool.query('SELECT item_name,quantity,unit_price,line_total,notes,customizations FROM order_items WHERE order_id=$1 ORDER BY id',[order.id]),
    pool.query('SELECT status,note,created_at FROM order_status_history WHERE order_id=$1 ORDER BY created_at',[order.id])
  ]);
  res.json({order,items:items.rows,history:history.rows});
}));

module.exports=router;
