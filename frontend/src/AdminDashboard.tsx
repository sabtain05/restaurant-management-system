
import React, { useEffect, useState } from 'react'
import './AdminDashboard.css'
import Orders from './Orders'
import MenuManagement from './MenuManagement'
import TableManagement from './TableManagement'
import Employees from './Employees'
import Inventory from './Inventory'
import Reports from './Reports'
import Settings from './Settings'
import { apiRequest } from './api'

interface AdminDashboardProps {
  onLogout: () => void
}

interface DashboardData {
  todaySales: number
  todayOrders: {
    total_orders: number
    pending_orders: number
    preparing_orders: number
    completed_orders: number
  }
  tables: {
    total_tables: number
    available_tables: number
    occupied_tables: number
  }
  lowStockItems: number
  recentOrders: {
    id: number
    order_number: string
    order_type: string
    status: string
    total_amount: number
    created_at: string
  }[]
}

const navigation: [string, React.ReactNode][] = [
  ['Dashboard', <svg key="i0" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>],
  ['Orders', <svg key="i1" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="4" y="4" width="8" height="8"/><rect x="12" y="12" width="8" height="8"/></svg>],
  ['Menu Management', <svg key="i2" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>],
  ['Table Management', <svg key="i3" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>],
  ['Employees', <svg key="i4" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><circle cx="12" cy="7" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>],
  ['Inventory', <svg key="i5" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>],
  ['Reports', <svg key="i6" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="4" y="4" width="16" height="16"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/></svg>],
  ['Settings', <svg key="i7" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-0.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h0.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33h0.09a1.65 1.65 0 0 0 1.51-1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-0.09A1.65 1.65 0 0 0 19.4 5a1.65 1.65 0 0 0-1.82-.33l-.06-.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0 2.83l.06.06a1.65 1.65 0 0 0 .33 1.82V9a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V19a1.65 1.65 0 0 0 1.51 1h0.09A1.65 1.65 0 0 0 20 19.4a1.65 1.65 0 0 0 1.82.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0-2.83l-.06-.06a1.65 1.65 0 0 0-.33-1.82V14a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33"/></svg>],
]

function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const [activePage, setActivePage] = useState('Dashboard')
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        const data = await apiRequest('/dashboard')
        setDashboardData(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load dashboard'
        )
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const user = JSON.parse(localStorage.getItem('rms_user') || '{}')

  const pages: Record<string, React.ReactNode> = {
    Orders: <Orders />,
    'Menu Management': <MenuManagement />,
    'Table Management': <TableManagement />,
    Employees: <Employees />,
    Inventory: <Inventory />,
    Reports: <Reports />,
    Settings: <Settings />,
  }

  const formatCurrency = (amount: number) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">R</div>
          <div>
            <strong>RMS</strong>
            <span>Admin Portal</span>
          </div>
        </div>

        <div className="admin-nav-title">MAIN MENU</div>

        <nav className="admin-navigation">
          {navigation.map(([label, icon]) => (
            <button
              key={label}
              className={`admin-nav-item ${
                activePage === label ? 'active' : ''
              }`}
              onClick={() => setActivePage(label)}
            >
              <span className="admin-nav-icon">{icon}</span>
              {label}
            </button>
          ))}
        </nav>

        <button className="admin-logout" onClick={onLogout}>
          ↪ <span>Logout</span>
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">Admin Portal</span>
            <h2>{activePage}</h2>
          </div>

          <div className="admin-user">
            <div className="admin-avatar">
              {(user.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user.name || 'Administrator'}</strong>
              <span>{user.role || 'Admin'}</span>
            </div>
          </div>
        </header>

        {activePage === 'Dashboard' ? (
          <section className="dashboard-content">
            <div className="dashboard-welcome">
              <div>
                <h1>Welcome back, {user.name || 'Admin'}!</h1>
                <p>Here is your restaurant's operational overview.</p>
              </div>
              <span className="dashboard-date">Live Overview</span>
            </div>

            {loading ? (
              <p>Loading dashboard data...</p>
            ) : error ? (
              <p style={{ color: 'red' }}>{error}</p>
            ) : dashboardData ? (
              <>
                <div className="dashboard-stats">
                  <div className="dashboard-stat-card">
                    <div className="stat-card-top">
                      <span>Total Orders</span>
                      <span className="stat-icon blue"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="4" y="4" width="8" height="8"/><rect x="12" y="12" width="8" height="8"/></svg></span>
                    </div>
                    <strong>{dashboardData.todayOrders.total_orders}</strong>
                    <small>Today's orders</small>
                  </div>

                  <div className="dashboard-stat-card">
                    <div className="stat-card-top">
                      <span>Revenue</span>
                      <span className="stat-icon green">＄</span>
                    </div>
                    <strong>{formatCurrency(dashboardData.todaySales)}</strong>
                    <small>Today's revenue</small>
                  </div>

                  <div className="dashboard-stat-card">
                    <div className="stat-card-top">
                      <span>Available Tables</span>
                      <span className="stat-icon orange"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="3" y="3" width="18" height="18" rx="2"/></svg></span>
                    </div>
                    <strong>{dashboardData.tables.available_tables}</strong>
                    <small>
                      Out of {dashboardData.tables.total_tables} tables
                    </small>
                  </div>

                  <div className="dashboard-stat-card">
                    <div className="stat-card-top">
                      <span>Low Stock Items</span>
                      <span className="stat-icon purple"><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"><rect x="5" y="5" width="14" height="14" rx="2"/></svg></span>
                    </div>
                    <strong>{dashboardData.lowStockItems}</strong>
                    <small>Items requiring attention</small>
                  </div>
                </div>

                <div className="dashboard-panels">
                  <div className="dashboard-panel">
                    <h3>Recent Orders</h3>

                    {dashboardData.recentOrders.length === 0 ? (
                      <p>No orders available yet.</p>
                    ) : (
                      dashboardData.recentOrders.map((order) => (
                        <div className="recent-order" key={order.id}>
                          <span>
                            <strong>{order.order_number}</strong>
                            <small>{order.order_type}</small>
                          </span>
                          <b>{formatCurrency(order.total_amount)}</b>
                          <em
                            className={
                              order.status === 'pending' ? 'pending' : ''
                            }
                          >
                            {order.status}
                          </em>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="dashboard-panel">
                    <h3>Quick Overview</h3>
                    <div className="overview-row">
                      <span>Orders waiting</span>
                      <strong>
                        {dashboardData.todayOrders.pending_orders}
                      </strong>
                    </div>
                    <div className="overview-row">
                      <span>Orders preparing</span>
                      <strong>
                        {dashboardData.todayOrders.preparing_orders}
                      </strong>
                    </div>
                    <div className="overview-row">
                      <span>Low stock items</span>
                      <strong>{dashboardData.lowStockItems}</strong>
                    </div>
                    <div className="overview-row">
                      <span>Occupied tables</span>
                      <strong>
                        {dashboardData.tables.occupied_tables}
                      </strong>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </section>
        ) : (
          pages[activePage]
        )}
      </main>
    </div>
  )
}

export default AdminDashboard
