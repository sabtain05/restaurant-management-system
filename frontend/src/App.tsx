
import './App.css'
import React, { useState } from 'react'
import AdminDashboard from './AdminDashboard'
import HRManagement from './HRManagement'
import Finance from './Finance'
import EmployeePortal from './EmployeePortal'
import CustomerPortal from './CustomerPortal'
import GuestOrdering from './GuestOrdering'
import { apiRequest } from './api'

type Portal = 'Admin' | 'Employee' | 'HR' | 'Finance' | 'Customer'

type CustomerUser = {
  name?: string
  full_name?: string
  email?: string
}

const portalFunctions: Record<Portal, string[]> = {
  Admin: [
    'Dashboard',
    'Orders',
    'Menu Management',
    'Table Management',
    'Employees',
    'Inventory',
    'Reports',
    'Settings',
  ],

  Employee: [
    'Dashboard',
    'My Profile',
    'Attendance',
    'My Shifts',
    'Order Management',
    'Leave Requests',
  ],

  HR: [
    'Dashboard',
    'Employee Records',
    'Attendance Management',
    'Shift Management',
    'Leave Management',
    'HR Reports',
  ],

  Finance: [
    'Dashboard',
    'Sales Management',
    'Expense Management',
    'Payment Management',
    'Profit & Loss',
    'Financial Reports',
  ],

  Customer: [
    'Dashboard',
    'Browse Menu',
    'Shopping Cart',
    'Place Order',
    'Order Tracking',
    'My Profile & Order History',
  ],
}

function App() {
  const [portal, setPortal] = useState<Portal | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [activePage, setActivePage] = useState('Dashboard')
  const [guestMode, setGuestMode] = useState(true)

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!portal) return

    try {
      setIsLoading(true)

      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          portal: portal.toLowerCase(),
        }),
      })

      if (String(data.user.role).toLowerCase() !== portal.toLowerCase()) {
        setError(`This account does not belong to the ${portal} Portal.`)
        return
      }

      localStorage.setItem('rms_token', data.token)
      localStorage.setItem('rms_user', JSON.stringify(data.user))

      setActivePage('Dashboard')
      setIsLoggedIn(true)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Login failed. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleLogout() {
    localStorage.removeItem('rms_token')
    localStorage.removeItem('rms_user')
    setIsLoggedIn(false)
    setPortal(null)
    setEmail('')
    setPassword('')
    setError('')
    setActivePage('Dashboard')
  }

  function selectPortal(selected: Portal) {
    setPortal(selected)
    setEmail('')
    setPassword('')
    setError('')
  }

  if (guestMode) return <GuestOrdering onStaffLogin={() => { setGuestMode(false); setPortal(null) }} />

  if (isLoggedIn && portal === 'Admin') {
    return <AdminDashboard onLogout={handleLogout} />
  }

  if (isLoggedIn && portal) {
    const user: CustomerUser = JSON.parse(
      localStorage.getItem('rms_user') || '{}'
    )

    return (
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <div className="admin-brand-icon">R</div>
            <div>
              <strong>RMS</strong>
              <span>{portal} Portal</span>
            </div>
          </div>

          <div className="admin-nav-title">MAIN MENU</div>

          <nav className="admin-navigation">
            {portalFunctions[portal].map((item, index) => (
              <button
                key={item}
                className={`admin-nav-item ${
                  activePage === item ? 'active' : ''
                }`}
                aria-current={activePage === item ? 'page' : undefined}
                onClick={() => setActivePage(item)}
              >
                <span className="admin-nav-icon">
                  {[
                    <svg key="a" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>,
                    <svg key="b" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><circle cx="12" cy="12" r="6"/></svg>,
                    <svg key="c" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="4" y="4" width="8" height="8"/><rect x="12" y="12" width="8" height="8"/></svg>,
                    <svg key="d" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M12 2V22M2 12H22"/></svg>,
                    <svg key="e" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>,
                    <svg key="f" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M6 6l12 12M18 6L6 18"/></svg>,
                  ][index % 6]}
                </span>
                {item}
              </button>
            ))}
          </nav>

          <button className="admin-logout" onClick={handleLogout}>
            ↪ <span>Logout</span>
          </button>
        </aside>

        <main className="admin-main">
          <header className="admin-topbar">
            <div>
              <span className="admin-breadcrumb">{portal} Portal</span>
              <h2>{activePage}</h2>
            </div>

            <div className="admin-user">
              <div className="admin-avatar">
                {(user.name || user.full_name || portal)
                  .charAt(0)
                  .toUpperCase()}
              </div>
              <div>
                <strong>{user.name || user.full_name || portal}</strong>
                <span>{portal}</span>
              </div>
            </div>
          </header>

          <section className="dashboard-content">
            {portal === 'HR' ? (
              <HRManagement />
            ) : portal === 'Finance' ? (
              <Finance />
            ) : portal === 'Customer' ? (
              <CustomerPortal activePage={activePage} user={user} onNavigate={setActivePage} />
            ) : portal === 'Employee' ? (
              <EmployeePortal user={user} activePage={activePage} />
            ) : (
              <>
                <div className="dashboard-welcome">
                  <div>
                    <h1>
                      Welcome, {user.name || user.full_name || portal}!
                    </h1>
                    <p>Welcome to your {portal} Portal.</p>
                  </div>
                </div>

                <div className="dashboard-panel">
                  <h3>{activePage}</h3>
                  <p>
                    {activePage === 'Dashboard'
                      ? `Your ${portal} dashboard is ready.`
                      : `${activePage} module is ready for implementation.`}
                  </p>
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="brand-section">
          <div className="brand-kicker"><span className="brand-icon">R</span><span>RESTAURANT OPERATIONS</span></div>
          <h1>Restaurant<br/><em>Management</em><br/>System</h1>
          <p className="brand-tagline">One workspace. Every operation.</p>

          <div className="brand-description">
            <div className="brand-rule"></div>
            <h2>Great service starts with a better system.</h2>
            <p>
              Bring orders, people, finance and customer experiences together
              in one connected restaurant workspace.
            </p>
            <div className="brand-feature-row">
              <span>01 <b>Operations</b></span>
              <span>02 <b>People</b></span>
              <span>03 <b>Experience</b></span>
            </div>
          </div>

          <div className="brand-footer">
            © 2026 Restaurant Management System
          </div>
        </div>

        <div className="form-section">
          <div className="form-content">
            {!portal ? (
              <>
                <h2>Select Your Portal</h2>
                <p className="subtitle">Choose your portal to continue.</p>

                <button type="button" className="guest-entry-button" onClick={() => setGuestMode(true)}>Order Food as Guest <span>↗</span><small>No account or login required</small></button>

                <div className="portal-grid">
                  {([
                    ['Admin', <svg key="p0" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M2 12V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/><path d="M9 12h6"/></svg>, 'Complete restaurant control'],
                    ['Employee', <svg key="p1" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>, 'Daily tasks and attendance'],
                    ['HR', <svg key="p2" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>, 'People, shifts and leave'],
                    ['Finance', <svg key="p3" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M12 1L3 5v6c0 5.65 0 8.5 0 8.5s0 2.85 7 8.5 7-2.85 7-8.5 0-2.85 0-8.5V5z"/></svg>, 'Sales and financial records'],
                    ['Customer', <svg key="p4" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>, 'Explore menu and orders'],
                  ] as [Portal, React.ReactNode, string][]).map(([item, icon, description]) => (
                    <button
                      className="portal-card"
                      key={item}
                      type="button"
                      onClick={() => selectPortal(item)}
                    >
                      <span className="portal-card-icon">{icon}</span>
                      <span className="portal-card-copy">
                        <strong>{item} Portal</strong>
                        <small>{description}</small>
                      </span>
                      <span className="portal-card-arrow">↗</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="login-eyebrow">SECURE WORKSPACE</div>
                <h2>Welcome back</h2>
                <p className="subtitle">Sign in to continue to your <strong>{portal}</strong> workspace.</p>
                <div className="selected-portal-chip"><span>●</span>{portal} Portal</div>

                <form onSubmit={handleLogin}>
                  <label htmlFor="rms-email">Email Address</label>
                  <input
                    id="rms-email"
                    type="email"
                    autoComplete="username"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label htmlFor="rms-password">Password</label>
                  <input
                    id="rms-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  {error && <p className="login-error" role="alert">{error}</p>}

                  <button type="submit" disabled={isLoading}>
                    {isLoading ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>

                <button
                  type="button"
                  style={{ marginTop: '12px' }}
                  onClick={() => setPortal(null)}
                >
                  Choose Another Portal
                </button>
              </>
            )}

            <p className="login-note">
              <span>⌑</span> Secure access · Role-based workspace
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
