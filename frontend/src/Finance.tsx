import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Order={id:number|string;order_number:string;customer_name?:string;total_amount:number|string;status:string;payment_status:string;payment_method?:string;created_at:string}
type Expense={id:number|string;title:string;category:string;amount:number|string;expense_date:string;payment_method?:string}
type Sale={date:string;revenue:number|string;order_count:number}
const headers=()=>({Authorization:`Bearer ${localStorage.getItem('rms_token')||''}`})
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const startDate=()=>{const d=new Date();d.setDate(d.getDate()-29);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const money=(v:number|string)=>`Rs. ${Number(v||0).toLocaleString()}`
const tabs=['Dashboard','Sales Management','Expense Management','Payment Management','Profit & Loss','Financial Reports']

function Finance(){
 const [tab,setTab]=useState('Dashboard')
 const [orders,setOrders]=useState<Order[]>([])
 const [expenses,setExpenses]=useState<Expense[]>([])
 const [sales,setSales]=useState<Sale[]>([])
 const [title,setTitle]=useState('');const [category,setCategory]=useState('Supplies');const [amount,setAmount]=useState('');const [date,setDate]=useState(today())
 const [loading,setLoading]=useState(true);const [saving,setSaving]=useState(false);const [error,setError]=useState('');const [success,setSuccess]=useState('')
 const load=useCallback(async()=>{
  setError('')
  try{
   const [o,e,s]=await Promise.all([
    apiRequest('/orders',{headers:headers()}),
    apiRequest('/expenses',{headers:headers()}),
    apiRequest(`/reports/sales?from=${startDate()}&to=${today()}`,{headers:headers()})
   ])
   setOrders(o.data||[]);setExpenses(e.data||[]);setSales(s.data||[])
  }catch(err){setError(err instanceof Error?err.message:'Unable to load finance data.')}
  finally{setLoading(false)}
 },[])
 useEffect(()=>{
  let cancelled=false
  const start=async()=>{await Promise.resolve();if(!cancelled)await load()}
  void start()
  return ()=>{cancelled=true}
 },[load])
 const revenue=sales.reduce((sum,s)=>sum+Number(s.revenue),0)
 const expenseTotal=expenses.filter(e=>String(e.expense_date).slice(0,10)>=startDate()).reduce((sum,e)=>sum+Number(e.amount),0)
 const net=revenue-expenseTotal
 const unpaid=orders.filter(o=>o.payment_status==='unpaid'&&!['cancelled'].includes(o.status))
 async function addExpense(event:FormEvent){
  event.preventDefault();setSaving(true);setError('');setSuccess('')
  try{await apiRequest('/expenses',{method:'POST',headers:headers(),body:JSON.stringify({title,category,amount:Number(amount),expense_date:date})});setTitle('');setAmount('');await load();setSuccess('Expense recorded successfully.')}
  catch(err){setError(err instanceof Error?err.message:'Unable to save expense.')}finally{setSaving(false)}
 }
 async function deleteExpense(id:number|string){
  if(!window.confirm('Delete this expense record?'))return
  try{await apiRequest(`/expenses/${id}`,{method:'DELETE',headers:headers()});await load();setSuccess('Expense deleted.')}
  catch(err){setError(err instanceof Error?err.message:'Unable to delete expense.')}
 }
 async function updatePayment(order:Order,status:string){
  try{await apiRequest(`/orders/${order.id}/payment`,{method:'PATCH',headers:headers(),body:JSON.stringify({paymentStatus:status,paymentMethod:status==='paid'?(order.payment_method||'cash'):order.payment_method||null})});await load();setSuccess(`Payment for ${order.order_number} updated.`)}
  catch(err){setError(err instanceof Error?err.message:'Unable to update payment.')}
 }
  return <section className="module-page">
  <div className="module-heading"><div><h1>Finance Management</h1><p>Monitor sales, payments, expenses and financial performance.</p></div><button className="module-button secondary" onClick={()=>{setLoading(true);void load()}}>Refresh</button></div>
  {error&&<p className="employee-alert error">{error}</p>}{success&&<p className="employee-alert success">{success}</p>}
  <div className="module-toolbar">{tabs.map(t=><button key={t} className={`module-button ${tab===t?'':'secondary'}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
  {loading?<p>Loading financial records...</p>:<>
   {tab==='Dashboard'&&<><div className="module-stats"><div className="module-stat"><span>Revenue (30 Days)</span><strong>{money(revenue)}</strong></div><div className="module-stat"><span>Expenses (30 Days)</span><strong>{money(expenseTotal)}</strong></div><div className="module-stat"><span>Net Profit / Loss</span><strong>{money(net)}</strong></div><div className="module-stat"><span>Unpaid Orders</span><strong>{unpaid.length}</strong></div></div><div className="module-card"><h3>Financial Overview</h3><p>Total orders: {orders.length}</p><p>Paid orders: {orders.filter(o=>o.payment_status==='paid').length}</p><p>Unpaid orders: {unpaid.length}</p></div></>}
   {tab==='Sales Management'&&<><div className="module-stats"><div className="module-stat"><span>Total Sales</span><strong>{money(revenue)}</strong></div><div className="module-stat"><span>Orders</span><strong>{sales.reduce((n,s)=>n+Number(s.order_count),0)}</strong></div><div className="module-stat"><span>Average Daily Sales</span><strong>{money(sales.length?revenue/sales.length:0)}</strong></div></div><Table headers={['Date','Orders','Revenue']} rows={sales.map(s=>[String(s.date).slice(0,10),String(s.order_count),money(s.revenue)])}/></>}
   {tab==='Expense Management'&&<><div className="module-card"><h3>Record Expense</h3><form className="module-form" onSubmit={addExpense}><label>Description<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Expense details"/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{['Supplies','Utilities','Rent','Salary','Maintenance','Other'].map(c=><option key={c}>{c}</option>)}</select></label><label>Amount (PKR)<input required min="1" type="number" value={amount} onChange={e=>setAmount(e.target.value)}/></label><label>Date<input required type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><button className="module-button" disabled={saving}>{saving?'Saving...':'Save Expense'}</button></form></div><Table headers={['Date','Description','Category','Amount','Action']} rows={expenses.map(e=>[String(e.expense_date).slice(0,10),e.title,e.category||'Other',money(e.amount),<button onClick={()=>void deleteExpense(e.id)}>Delete</button>])}/></>}
   {tab==='Payment Management'&&<><div className="module-stats"><div className="module-stat"><span>Paid Orders</span><strong>{orders.filter(o=>o.payment_status==='paid').length}</strong></div><div className="module-stat"><span>Unpaid Orders</span><strong>{unpaid.length}</strong></div><div className="module-stat"><span>Unpaid Amount</span><strong>{money(unpaid.reduce((s,o)=>s+Number(o.total_amount),0))}</strong></div></div><div className="module-table-wrap"><table className="module-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment Status</th><th>Mark Paid</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td>{o.order_number}</td><td>{o.customer_name||'Walk-in'}</td><td>{money(o.total_amount)}</td><td>{o.payment_status}</td><td>{o.payment_status==='paid'?'Paid':<button onClick={()=>void updatePayment(o,'paid')}>Mark Paid</button>}</td></tr>)}</tbody></table></div></>}
   {tab==='Profit & Loss'&&<><div className="module-stats"><div className="module-stat"><span>Revenue</span><strong>{money(revenue)}</strong></div><div className="module-stat"><span>Expenses</span><strong>{money(expenseTotal)}</strong></div><div className="module-stat"><span>{net>=0?'Net Profit':'Net Loss'}</span><strong>{money(Math.abs(net))}</strong></div></div><div className="module-card"><h3>Profit & Loss Statement</h3><p>Period: Last 30 days</p><p>Sales Revenue: {money(revenue)}</p><p>Recorded Expenses: {money(expenseTotal)}</p><hr/><strong>{net>=0?'Net Profit':'Net Loss'}: {money(Math.abs(net))}</strong><p className="module-note">This is an operational summary based on recorded sales and expenses, not a tax or audited statement.</p></div></>}
   {tab==='Financial Reports'&&<><div className="module-stats"><div className="module-stat"><span>Transactions</span><strong>{sales.length+expenses.length}</strong></div><div className="module-stat"><span>Sales Days</span><strong>{sales.length}</strong></div><div className="module-stat"><span>Expense Records</span><strong>{expenses.length}</strong></div><div className="module-stat"><span>Net Result</span><strong>{money(net)}</strong></div></div><h3>Sales Report</h3><Table headers={['Date','Order Count','Revenue']} rows={sales.map(s=>[String(s.date).slice(0,10),String(s.order_count),money(s.revenue)])}/><h3 style={{marginTop:20}}>Expense Report</h3><Table headers={['Date','Description','Category','Amount']} rows={expenses.map(e=>[String(e.expense_date).slice(0,10),e.title,e.category||'Other',money(e.amount)])}/></>}
  </>}
 </section>
}
function Table({headers,rows}:{headers:string[];rows:(string|number|ReactNode)[][]}){
 return <div className="module-table-wrap"><table className="module-table"><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>):<tr><td colSpan={headers.length}>No records available.</td></tr>}</tbody></table></div>
}
export default Finance
