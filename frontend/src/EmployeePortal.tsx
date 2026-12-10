
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type EmployeePortalProps = {
  user: { id?: number | string; full_name?: string; name?: string; email?: string }
  activePage: string
}

type Profile = {
  id: number
  full_name: string
  email: string
  phone: string | null
  job_title: string | null
  hire_date: string | null
  status: string
  shift: string | null
}

type Attendance = {
  id: number
  attendance_date: string
  check_in: string | null
  check_out: string | null
  status: string
  notes?: string | null
}

type Shift = {
  id: number
  shift_date: string
  start_time: string
  end_time: string
  notes: string | null
}

type Leave = {
  id: number
  leave_type: string
  start_date: string
  end_date: string
  reason: string
  status: string
  created_at: string
}

type Order = {
  id: number
  order_number: string
  order_type: string
  customer_name: string | null
  status: string
  total_amount: string | number
  created_at: string
  table_number: string | null
  items?: { item_name: string; quantity: number; unit_price?: number | string; line_total?: number | string; notes?: string | null; customizations?: { variant?: string | null; modifiers?: string[] } }[]
}

type Dashboard = {
  attendance: { days_present: number; days_absent: number }
  pendingLeaves: number
  activeOrders: number
  nextShift: Shift | null
  employee: Profile
}

const money = (value: number | string) =>
  `Rs. ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`

const dateText = (value?: string | null) =>
  value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString() : '—'

const timeText = (value?: string | null) =>
  value ? String(value).slice(0, 5) : '—'

const statusClass = (status: string) =>
  status === 'approved' || status === 'completed' || status === 'ready'
    ? 'good'
    : status === 'rejected' || status === 'cancelled'
      ? 'bad'
      : 'warn'

export default function EmployeePortal({ user, activePage }: EmployeePortalProps) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [regularShift, setRegularShift] = useState<string | null>(null)
  const [leaves, setLeaves] = useState<Leave[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [availableOrders, setAvailableOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [leaveType, setLeaveType] = useState('Casual')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      if (activePage === 'Dashboard') {
        const [d, p] = await Promise.all([
          apiRequest('/employee/dashboard'),
          apiRequest('/employee/profile')
        ])

        setDashboard(d as Dashboard)
        setProfile(p.data as Profile)
      } else if (activePage === 'My Profile') {
        const p = await apiRequest('/employee/profile')
        setProfile(p.data as Profile)
        setName(p.data.full_name || '')
        setPhone(p.data.phone || '')
      } else if (activePage === 'Attendance') {
        const a = await apiRequest('/employee/attendance')
        setAttendance(a.data as Attendance[])
        setTodayAttendance(a.today as Attendance | null)
      } else if (activePage === 'My Shifts') {
        const s = await apiRequest('/employee/shifts')
        setShifts(s.data as Shift[])
        setRegularShift(s.regularShift)
      } else if (activePage === 'Order Management') {
        const [o, a] = await Promise.all([
          apiRequest('/employee/orders'),
          apiRequest('/employee/orders/available')
        ])

        setOrders(o.data as Order[])
        setAvailableOrders(a.data as Order[])
      } else if (activePage === 'Leave Requests') {
        const l = await apiRequest('/employee/leave-requests')
        setLeaves(l.data as Leave[])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load this section.')
    } finally {
      setLoading(false)
    }
  }, [activePage])

  // Run loading asynchronously to avoid the React set-state-in-effect warning.
  useEffect(() => {
    let cancelled = false

    const startLoading = async () => {
      await Promise.resolve()

      if (!cancelled) {
        await load()
      }
    }

    void startLoading()

    return () => {
      cancelled = true
    }
  }, [load])

  async function runAction(
    endpoint: string,
    options: RequestInit,
    success: string
  ) {
    setBusy(true)
    setError('')
    setMessage('')

    try {
      const result = await apiRequest(endpoint, options)
      setMessage(result.message || success)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    await runAction(
      '/employee/profile',
      {
        method: 'PATCH',
        body: JSON.stringify({ full_name: name, phone })
      },
      'Profile saved.'
    )

    setEditingProfile(false)
  }

  async function submitLeave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    await runAction(
      '/employee/leave-requests',
      {
        method: 'POST',
        body: JSON.stringify({
          leave_type: leaveType,
          start_date: startDate,
          end_date: endDate,
          reason
        })
      },
      'Leave request submitted.'
    )

    setStartDate('')
    setEndDate('')
    setReason('')
  }

  async function changeOrderStatus(order: Order) {
    const next =
      order.status === 'pending'
        ? 'confirmed'
        : order.status === 'confirmed'
          ? 'preparing'
          : order.status === 'preparing'
            ? 'ready'
            : order.status === 'ready'
              ? (order.order_type === 'delivery' ? 'out_for_delivery' : 'completed')
              : order.status === 'out_for_delivery'
                ? 'completed'
                : ''

    if (!next) return

    await runAction(
      `/employee/orders/${order.id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: next })
      },
      'Order status updated.'
    )
  }

  const employeeName =
    profile?.full_name || user.full_name || user.name || 'Restaurant Employee'

  return (
    <div className="module-page employee-page">
      <div className="module-heading">
        <div>
          <h1>{activePage === 'Dashboard' ? `Welcome, ${employeeName}` : activePage}</h1>
          <p>Your employee workspace and work information</p>
        </div>

        <button
          className="module-button secondary"
          onClick={() => void load()}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      {error && <div className="employee-alert error">{error}</div>}
      {message && <div className="employee-alert success">{message}</div>}

      {loading ? (
        <div className="module-card employee-loading">
          Loading {activePage.toLowerCase()}…
        </div>
      ) : (
        <>
          {activePage === 'Dashboard' && (
            <>
              <div className="module-stats">
                <div className="module-stat">
                  <span>Present Days This Month</span>
                  <strong>{dashboard?.attendance.days_present ?? 0}</strong>
                </div>

                <div className="module-stat">
                  <span>Absent Days This Month</span>
                  <strong>{dashboard?.attendance.days_absent ?? 0}</strong>
                </div>

                <div className="module-stat">
                  <span>Active Orders</span>
                  <strong>{dashboard?.activeOrders ?? 0}</strong>
                </div>

                <div className="module-stat">
                  <span>Pending Leave Requests</span>
                  <strong>{dashboard?.pendingLeaves ?? 0}</strong>
                </div>
              </div>

              <div className="employee-two-col">
                <div className="module-card">
                  <h3>My Work Profile</h3>
                  <p><b>Name:</b> {employeeName}</p>
                  <p><b>Position:</b> {dashboard?.employee.job_title || 'Not assigned'}</p>
                  <p><b>Email:</b> {dashboard?.employee.email || user.email || '—'}</p>
                  <p><b>Regular Shift:</b> {dashboard?.employee.shift || 'Not assigned'}</p>
                </div>

                <div className="module-card">
                  <h3>Next Scheduled Shift</h3>

                  {dashboard?.nextShift ? (
                    <>
                      <p><b>Date:</b> {dateText(dashboard.nextShift.shift_date)}</p>
                      <p>
                        <b>Time:</b> {timeText(dashboard.nextShift.start_time)} –{' '}
                        {timeText(dashboard.nextShift.end_time)}
                      </p>
                      <p>{dashboard.nextShift.notes || 'Be ready before your shift starts.'}</p>
                    </>
                  ) : (
                    <p className="module-empty">No upcoming shift has been scheduled.</p>
                  )}
                </div>
              </div>
            </>
          )}

          {activePage === 'My Profile' && (
            <div className="module-card">
              <div className="employee-card-head">
                <h3>Personal Information</h3>
                <button
                  className="module-button secondary"
                  onClick={() => setEditingProfile(!editingProfile)}
                >
                  {editingProfile ? 'Cancel' : 'Edit Profile'}
                </button>
              </div>

              {editingProfile ? (
                <form className="module-form" onSubmit={saveProfile}>
                  <label>
                    Full Name
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      value={name}
                      onChange={e => setName(e.target.value)}
                    />
                  </label>

                  <label>
                    Email
                    <input value={profile?.email || user.email || ''} disabled />
                  </label>

                  <label>
                    Phone Number
                    <input
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                    />
                  </label>

                  <label>
                    Job Title
                    <input value={profile?.job_title || 'Not assigned'} disabled />
                  </label>

                  <button className="module-button" type="submit" disabled={busy}>
                    Save Changes
                  </button>
                </form>
              ) : (
                <div className="employee-profile-grid">
                  <p><span>Full Name</span><b>{profile?.full_name || employeeName}</b></p>
                  <p><span>Email</span><b>{profile?.email || user.email || '—'}</b></p>
                  <p><span>Phone</span><b>{profile?.phone || 'Not provided'}</b></p>
                  <p><span>Job Title</span><b>{profile?.job_title || 'Not assigned'}</b></p>
                  <p><span>Hire Date</span><b>{dateText(profile?.hire_date)}</b></p>
                  <p><span>Employment Status</span><b>{profile?.status || '—'}</b></p>
                </div>
              )}
            </div>
          )}

          {activePage === 'Attendance' && (
            <>
              <div className="module-card employee-attendance-action">
                <div>
                  <h3>Today's Attendance</h3>
                  <p>Check in when your shift begins and check out before leaving.</p>

                  {todayAttendance && (
                    <p>
                      <b>Check-in:</b> {timeText(todayAttendance.check_in)} &nbsp;
                      <b>Check-out:</b> {timeText(todayAttendance.check_out)}
                    </p>
                  )}
                </div>

                <div className="employee-actions">
                  <button
                    className="module-button"
                    disabled={busy || !!todayAttendance?.check_in}
                    onClick={() =>
                      void runAction(
                        '/employee/attendance/check-in',
                        { method: 'POST' },
                        'Check-in recorded.'
                      )
                    }
                  >
                    Check In
                  </button>

                  <button
                    className="module-button secondary"
                    disabled={busy || !todayAttendance?.check_in || !!todayAttendance?.check_out}
                    onClick={() =>
                      void runAction(
                        '/employee/attendance/check-out',
                        { method: 'POST' },
                        'Check-out recorded.'
                      )
                    }
                  >
                    Check Out
                  </button>
                </div>
              </div>

              <div className="module-table-wrap">
                <table className="module-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {attendance.map(row => (
                      <tr key={row.id}>
                        <td>{dateText(row.attendance_date)}</td>
                        <td>{timeText(row.check_in)}</td>
                        <td>{timeText(row.check_out)}</td>
                        <td>
                          <span className={`module-status ${statusClass(row.status)}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {attendance.length === 0 && (
                      <tr>
                        <td colSpan={4} className="module-empty">
                          No attendance records found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activePage === 'My Shifts' && (
            <>
              <div className="module-card">
                <h3>Regular Shift</h3>
                <p>{regularShift || 'Your regular shift has not been assigned by HR.'}</p>
              </div>

              <div className="module-table-wrap">
                <table className="module-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Notes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {shifts.map(row => (
                      <tr key={row.id}>
                        <td>{dateText(row.shift_date)}</td>
                        <td>{timeText(row.start_time)}</td>
                        <td>{timeText(row.end_time)}</td>
                        <td>{row.notes || '—'}</td>
                      </tr>
                    ))}

                    {shifts.length === 0 && (
                      <tr>
                        <td colSpan={4} className="module-empty">
                          No shift schedule has been published yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activePage === 'Order Management' && (
            <>
              <div className="module-card">
                <h3>Available Orders</h3>
                <p>Claim an unassigned order to begin processing it.</p>

                {availableOrders.length === 0 ? (
                  <div className="module-empty">
                    There are no unassigned orders right now.
                  </div>
                ) : (
                  <div className="employee-order-grid">
                    {availableOrders.map(order => (
                      <div className="employee-order-card" key={order.id}>
                        <div>
                          <b>{order.order_number}</b>
                          <span className={`module-status ${statusClass(order.status)}`}>
                            {order.status}
                          </span>
                        </div>

                        <p>
                          {order.order_type.replace('_', ' ')}
                          {order.table_number ? ` · Table ${order.table_number}` : ''}
                        </p>

                        <p>
                          {order.customer_name || 'Walk-in customer'} · {money(order.total_amount)}
                        </p>

                        <button
                          className="module-button"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              `/employee/orders/${order.id}/claim`,
                              { method: 'POST' },
                              'Order claimed.'
                            )
                          }
                        >
                          Claim Order
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <h3 className="employee-section-title">My Assigned Orders</h3>

              <div className="employee-order-grid">
                {orders.map(order => (
                  <div className="employee-order-card" key={order.id}>
                    <div>
                      <b>{order.order_number}</b>
                      <span className={`module-status ${statusClass(order.status)}`}>
                        {order.status}
                      </span>
                    </div>

                    <p>
                      {order.order_type.replace('_', ' ')}
                      {order.table_number ? ` · Table ${order.table_number}` : ''}
                    </p>

                    <p>
                      {order.customer_name || 'Walk-in customer'} · {money(order.total_amount)}
                    </p>

                    {order.items?.map((item, i) => (
                      <small key={`${item.item_name}-${i}`}>
                        {item.quantity} × {item.item_name}{item.customizations?.variant ? ` · ${item.customizations.variant}` : ''}{item.customizations?.modifiers?.length ? ` · ${item.customizations.modifiers.join(', ')}` : ''}{item.notes ? ` — ${item.notes}` : ''}
                      </small>
                    ))}

                    {['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'].includes(order.status) && (
                      <button
                        className="module-button"
                        disabled={busy}
                        onClick={() => void changeOrderStatus(order)}
                      >
                        Mark{' '}
                        {order.status === 'pending'
                          ? 'Confirm'
                          : order.status === 'confirmed'
                            ? 'Preparing'
                            : order.status === 'preparing'
                              ? 'Ready'
                              : 'Completed'}
                      </button>
                    )}
                  </div>
                ))}

                {orders.length === 0 && (
                  <div className="module-card module-empty">
                    You have no assigned orders.
                  </div>
                )}
              </div>
            </>
          )}

          {activePage === 'Leave Requests' && (
            <>
              <div className="module-card">
                <h3>Apply for Leave</h3>

                <form className="module-form employee-leave-form" onSubmit={submitLeave}>
                  <label>
                    Leave Type
                    <select
                      value={leaveType}
                      onChange={e => setLeaveType(e.target.value)}
                    >
                      <option>Casual</option>
                      <option>Sick</option>
                      <option>Annual</option>
                      <option>Emergency</option>
                      <option>Unpaid</option>
                    </select>
                  </label>

                  <label>
                    Start Date
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                    />
                  </label>

                  <label>
                    End Date
                    <input
                      type="date"
                      min={startDate || undefined}
                      required
                      value={endDate}
                      onChange={e => setEndDate(e.target.value)}
                    />
                  </label>

                  <label className="employee-reason">
                    Reason
                    <textarea
                      required
                      rows={3}
                      value={reason}
                      onChange={e => setReason(e.target.value)}
                      placeholder="Briefly explain your leave request"
                    />
                  </label>

                  <button className="module-button" type="submit" disabled={busy}>
                    Submit Leave Request
                  </button>
                </form>
              </div>

              <h3 className="employee-section-title">My Leave History</h3>

              <div className="module-table-wrap">
                <table className="module-table">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>From</th>
                      <th>To</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Applied</th>
                    </tr>
                  </thead>

                  <tbody>
                    {leaves.map(row => (
                      <tr key={row.id}>
                        <td>{row.leave_type}</td>
                        <td>{dateText(row.start_date)}</td>
                        <td>{dateText(row.end_date)}</td>
                        <td>{row.reason}</td>
                        <td>
                          <span className={`module-status ${statusClass(row.status)}`}>
                            {row.status}
                          </span>
                        </td>
                        <td>{dateText(row.created_at)}</td>
                      </tr>
                    ))}

                    {leaves.length === 0 && (
                      <tr>
                        <td colSpan={6} className="module-empty">
                          You have not submitted any leave requests.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
