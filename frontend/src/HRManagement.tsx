import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Staff = { id: number | string; full_name: string; email?: string; phone?: string; job_title?: string; shift?: string; status?: string; hire_date?: string }
type Attendance = { id: number | string; employee_id: number | string; attendance_date: string; status: string; check_in?: string; check_out?: string }
type LeaveRequest = { id: number | string; employee_id: number | string; leave_type: string; start_date: string; end_date: string; reason: string; status: string }
type ScheduledShift = { id:number|string; employee_id:number|string; shift_date:string; start_time:string; end_time:string; notes?:string }
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('rms_token') || ''}` })
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
const tabs = ['Dashboard','Employee Records','Attendance Management','Shift Management','Leave Management','HR Reports']
const shifts = ['Morning','Evening','Night']

function HRManagement() {
  const [tab,setTab] = useState('Dashboard')
  const [staff,setStaff] = useState<Staff[]>([])
  const [attendance,setAttendance] = useState<Attendance[]>([])
  const [leave,setLeave] = useState<LeaveRequest[]>([])
  const [scheduledShifts,setScheduledShifts] = useState<ScheduledShift[]>([])
  const [shiftEmployee,setShiftEmployee] = useState('')
  const [shiftDate,setShiftDate] = useState(today())
  const [shiftStart,setShiftStart] = useState('09:00')
  const [shiftEnd,setShiftEnd] = useState('17:00')
  const [shiftNotes,setShiftNotes] = useState('')
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [success,setSuccess] = useState('')
  const [name,setName] = useState('')
  const [email,setEmail] = useState('')
  const [phone,setPhone] = useState('')
  const [jobTitle,setJobTitle] = useState('')
  const [hireDate,setHireDate] = useState(today())
  const [saving,setSaving] = useState(false)

  const load = useCallback(async () => {
    setError('')
    try {
      const [e,a,l,sh] = await Promise.all([
        apiRequest('/employees',{headers:headers()}),
        apiRequest('/attendance',{headers:headers()}),
        apiRequest('/leave_requests',{headers:headers()}),
        apiRequest('/employee_shifts',{headers:headers()})
      ])
      setStaff(e.data || []); setAttendance(a.data || []); setLeave(l.data || []); setScheduledShifts(sh.data || [])
    } catch(err) { setError(err instanceof Error ? err.message : 'Unable to load HR data.') }
    finally { setLoading(false) }
  },[])
  useEffect(() => {
    let cancelled = false
    const start = async () => {
      await Promise.resolve()
      if (!cancelled) await load()
    }
    void start()
    return () => { cancelled = true }
  },[load])

  async function addEmployee(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(''); setSuccess('')
    try {
      await apiRequest('/employees',{method:'POST',headers:headers(),body:JSON.stringify({full_name:name,email:email || null,phone:phone || null,job_title:jobTitle || null,hire_date:hireDate,status:'active'})})
      setName('');setEmail('');setPhone('');setJobTitle('');setHireDate(today())
      await load();setSuccess('Employee record added successfully.')
    } catch(err) { setError(err instanceof Error ? err.message : 'Unable to add employee.') }
    finally { setSaving(false) }
  }
  async function addScheduledShift(event:FormEvent) {
    event.preventDefault()
    if(!shiftEmployee){setError('Select an employee for the scheduled shift.');return}
    setError('');setSuccess('')
    try {
      await apiRequest('/employee_shifts',{method:'POST',headers:headers(),body:JSON.stringify({employee_id:Number(shiftEmployee),shift_date:shiftDate,start_time:shiftStart,end_time:shiftEnd,notes:shiftNotes || null})})
      setShiftNotes('');await load();setSuccess('Scheduled shift assigned successfully.')
    } catch(err) { setError(err instanceof Error ? err.message : 'Unable to assign scheduled shift.') }
  }
  async function updateAttendance(employeeId:number|string,status:string) {
    if(!status)return
    setError('');setSuccess('')
    try { await apiRequest('/attendance',{method:'POST',headers:headers(),body:JSON.stringify({employee_id:Number(employeeId),attendance_date:today(),status})});await load();setSuccess('Attendance saved.') }
    catch(err){setError(err instanceof Error?err.message:'Unable to update attendance.')}
  }
  async function updateShift(employeeId:number|string,shift:string) {
    setError('');setSuccess('')
    try { await apiRequest(`/employees/${employeeId}`,{method:'PATCH',headers:headers(),body:JSON.stringify({shift})});await load();setSuccess('Shift updated.') }
    catch(err){setError(err instanceof Error?err.message:'Unable to update shift.')}
  }
  async function updateLeave(id:number|string,status:string) {
    setError('');setSuccess('')
    try { await apiRequest(`/leave_requests/${id}`,{method:'PATCH',headers:headers(),body:JSON.stringify({status})});await load();setSuccess('Leave decision saved.')}
    catch(err){setError(err instanceof Error?err.message:'Unable to update leave request.')}
  }
  const todaysAttendance=attendance.filter(a=>String(a.attendance_date).slice(0,10)===today())
  const pending=leave.filter(l=>l.status==='pending').length
  const present=todaysAttendance.filter(a=>['present','late','half_day'].includes(a.status)).length
  const absent=todaysAttendance.filter(a=>a.status==='absent').length
  const employeeName=(id:number|string)=>staff.find(s=>Number(s.id)===Number(id))?.full_name || 'Unknown employee'

  return <section className="module-page">
    <div className="module-heading"><div><h1>Human Resources</h1><p>Manage employee records, attendance, shifts and leave.</p></div><button className="module-button secondary" onClick={()=>{setLoading(true);void load()}}>Refresh</button></div>
    {error&&<p className="employee-alert error">{error}</p>}{success&&<p className="employee-alert success">{success}</p>}
    <div className="module-toolbar">{tabs.map(t=><button key={t} className={`module-button ${tab===t?'':'secondary'}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {loading?<p>Loading HR records...</p>:<>
      {tab==='Dashboard'&&<>
        <div className="module-stats"><div className="module-stat"><span>Total Employees</span><strong>{staff.length}</strong></div><div className="module-stat"><span>Present Today</span><strong>{present}</strong></div><div className="module-stat"><span>Absent Today</span><strong>{absent}</strong></div><div className="module-stat"><span>Pending Leave</span><strong>{pending}</strong></div></div>
        <div className="module-card"><h3>HR Overview</h3><p>Active employees: {staff.filter(s=>s.status==='active').length}</p><p>Attendance records today: {todaysAttendance.length}</p><p>Leave requests awaiting decision: {pending}</p></div>
      </>}
      {tab==='Employee Records'&&<>
        <div className="module-card"><h3>Add Employee Record</h3><form className="module-form" onSubmit={addEmployee}>
          <label>Full Name<input required value={name} onChange={e=>setName(e.target.value)} /></label>
          <label>Email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
          <label>Phone<input value={phone} onChange={e=>setPhone(e.target.value)} /></label>
          <label>Job Title<input value={jobTitle} onChange={e=>setJobTitle(e.target.value)} placeholder="e.g. Waiter" /></label>
          <label>Hire Date<input type="date" value={hireDate} onChange={e=>setHireDate(e.target.value)} /></label>
          <button className="module-button" disabled={saving}>{saving?'Saving...':'Add Employee'}</button>
        </form></div>
        <DataTable headers={['Name','Email','Phone','Position','Shift','Status']} rows={staff.map(s=>[s.full_name,s.email||'—',s.phone||'—',s.job_title||'Not assigned',s.shift||'Not assigned',s.status||'active'])} />
      </>}
      {tab==='Attendance Management'&&<DataTable headers={['Employee','Date','Check In','Check Out','Status','Update Today']} rows={staff.map(s=>{const a=todaysAttendance.find(x=>Number(x.employee_id)===Number(s.id));return [s.full_name,a?.attendance_date||today(),a?.check_in||'—',a?.check_out||'—',a?.status||'Not marked',<select defaultValue={a?.status||''} onChange={e=>void updateAttendance(s.id,e.target.value)}><option value="">Select status</option>{['present','absent','late','half_day','leave'].map(v=><option key={v} value={v}>{v.replace('_',' ')}</option>)}</select>]})} />}
      {tab==='Shift Management'&&<>
        <div className="module-card"><h3>Schedule Employee Shift</h3><form className="module-form" onSubmit={addScheduledShift}>
          <label>Employee<select required value={shiftEmployee} onChange={e=>setShiftEmployee(e.target.value)}><option value="">Select employee</option>{staff.map(s=><option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>
          <label>Shift Date<input required type="date" min={today()} value={shiftDate} onChange={e=>setShiftDate(e.target.value)}/></label>
          <label>Start Time<input required type="time" value={shiftStart} onChange={e=>setShiftStart(e.target.value)}/></label>
          <label>End Time<input required type="time" value={shiftEnd} onChange={e=>setShiftEnd(e.target.value)}/></label>
          <label>Notes<input value={shiftNotes} onChange={e=>setShiftNotes(e.target.value)} placeholder="Optional"/></label>
          <button className="module-button">Assign Scheduled Shift</button>
        </form></div>
        <h3>Regular Shift Assignment</h3>
        <DataTable headers={['Employee','Position','Current Shift','Assign Regular Shift']} rows={staff.map(s=>[s.full_name,s.job_title||'—',s.shift||'Not assigned',<select value={s.shift||''} onChange={e=>void updateShift(s.id,e.target.value)}><option value="">Select shift</option>{shifts.map(v=><option key={v}>{v}</option>)}</select>])}/>
        <h3 style={{marginTop:20}}>Scheduled Shifts</h3>
        <DataTable headers={['Employee','Date','Start','End','Notes']} rows={scheduledShifts.map(s=>[employeeName(s.employee_id),String(s.shift_date).slice(0,10),s.start_time,s.end_time,s.notes||'—'])}/>
      </>}
      {tab==='Leave Management'&&<DataTable headers={['Employee','Leave Type','Start','End','Reason','Status','Decision']} rows={leave.map(l=>[employeeName(l.employee_id),l.leave_type,l.start_date,l.end_date,l.reason||'—',l.status,<select value={l.status} onChange={e=>void updateLeave(l.id,e.target.value)}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>])} />}
      {tab==='HR Reports'&&<><div className="module-stats"><div className="module-stat"><span>Total Attendance Records</span><strong>{attendance.length}</strong></div><div className="module-stat"><span>Present / Late</span><strong>{attendance.filter(a=>['present','late'].includes(a.status)).length}</strong></div><div className="module-stat"><span>Absent</span><strong>{attendance.filter(a=>a.status==='absent').length}</strong></div><div className="module-stat"><span>Approved Leaves</span><strong>{leave.filter(l=>l.status==='approved').length}</strong></div></div><DataTable headers={['Employee','Attendance Date','Status']} rows={attendance.slice(0,100).map(a=>[employeeName(a.employee_id),String(a.attendance_date).slice(0,10),a.status])} /></>}
    </>}
  </section>
}
function DataTable({headers,rows}:{headers:string[];rows:(string|number|ReactNode)[][]}) {
 return <div className="module-table-wrap"><table className="module-table"><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>):<tr><td colSpan={headers.length}>No records available.</td></tr>}</tbody></table></div>
}
export default HRManagement
