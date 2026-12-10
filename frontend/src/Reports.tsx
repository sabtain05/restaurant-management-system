
import { useEffect, useState } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type DailySale = {
  day: string
  date: string
  value: number | string
}

type ReportData = {
  total_orders: number
  completed_orders: number
  cancelled_orders: number
  total_sales: number | string
  average_order: number | string
  top_selling_item: string | null
  top_item_quantity: number | null
  daily_sales: DailySale[]
}

type ReportResponse = {
  data: ReportData
  operational: {
    completedOrders: number
    cancelledOrders: number
    preparationTime: number | null
    customerFeedback: number | null
  }
}

function Reports() {
  const [report, setReport] = useState<ReportResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadReport() {
      try {
        const result = await apiRequest('/reports/overview')

        if (!cancelled) {
          setReport(result as ReportResponse)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load reports.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadReport()

    return () => {
      cancelled = true
    }
  }, [])

  const sales = report?.data.daily_sales || []
  const max = Math.max(
    1,
    ...sales.map(item => Number(item.value) || 0)
  )

  const formatAmount = (amount: number | string) =>
    `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`

  if (loading) {
    return (
      <section className="module-page">
        <h1>Reports & Analytics</h1>
        <p>Loading reports...</p>
      </section>
    )
  }

  if (error || !report) {
    return (
      <section className="module-page">
        <div className="module-heading">
          <div>
            <h1>Reports & Analytics</h1>
            <p>Review sales performance and operational summaries.</p>
          </div>
          <button
            className="module-button"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
        <p className="module-note">
          {error || 'Report data could not be loaded.'}
        </p>
      </section>
    )
  }

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Review sales performance and operational summaries.</p>
        </div>
        <button
          className="module-button"
          onClick={() => window.print()}
        >
          Print Report
        </button>
      </div>

      <div className="module-stats">
        <div className="module-stat">
          <span>Weekly Sales</span>
          <strong>{formatAmount(report.data.total_sales)}</strong>
        </div>

        <div className="module-stat">
          <span>Total Orders</span>
          <strong>{report.data.total_orders}</strong>
        </div>

        <div className="module-stat">
          <span>Average Order</span>
          <strong>{formatAmount(report.data.average_order)}</strong>
        </div>

        <div className="module-stat">
          <span>Top Selling Item</span>
          <strong>
            {report.data.top_selling_item || 'No sales yet'}
          </strong>
        </div>
      </div>

      <div className="module-card">
        <h3>Weekly Sales Overview</h3>

        <div
          style={{
            display: 'flex',
            alignItems: 'end',
            gap: 14,
            height: 210,
            padding: '20px 8px 0'
          }}
        >
          {sales.map(item => (
            <div
              key={item.date}
              style={{
                flex: 1,
                textAlign: 'center',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'end',
                gap: 8
              }}
            >
              <span style={{ fontSize: 10, color: '#64748b' }}>
                {(Number(item.value) / 1000).toFixed(1)}k
              </span>

              <div
                title={formatAmount(item.value)}
                style={{
                  height: `${(Number(item.value) / max) * 145}px`,
                  background: '#3b82f6',
                  borderRadius: '6px 6px 0 0',
                  width: '100%'
                }}
              />

              <small style={{ color: '#64748b' }}>
                {item.day}
              </small>
            </div>
          ))}
        </div>
      </div>

      <div className="module-card">
        <h3>Operational Summary</h3>

        <div className="overview-row">
          <span>Orders completed</span>
          <strong>{report.operational.completedOrders}</strong>
        </div>

        <div className="overview-row">
          <span>Orders cancelled</span>
          <strong>{report.operational.cancelledOrders}</strong>
        </div>

        <div className="overview-row">
          <span>Average preparation time</span>
          <strong>Not tracked</strong>
        </div>

        <div className="overview-row">
          <span>Customer feedback received</span>
          <strong>Not tracked</strong>
        </div>
      </div>

      <p className="module-note">
        Sales and order figures are calculated from PostgreSQL records
        for the last 7 days.
      </p>
    </section>
  )
}

export default Reports
