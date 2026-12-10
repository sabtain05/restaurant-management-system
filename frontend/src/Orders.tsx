
import { useEffect, useState } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Order = {
  id: number
  order_number: string
  customer_name: string | null
  order_type: string
  total_amount: number
  status: string
  created_at: string
}

function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function getOrders() {
    return await apiRequest('/orders', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
      },
    })
  }

  useEffect(() => {
    let ignore = false

    async function fetchInitialOrders() {
      try {
        const data = await getOrders()

        if (!ignore) {
          setOrders(data.data || [])
          setError('')
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Unable to load orders'
          )
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchInitialOrders()

    return () => {
      ignore = true
    }
  }, [])

  async function loadOrders() {
    try {
      const data = await getOrders()
      setOrders(data.data || [])
      setError('')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load orders'
      )
    } finally {
      setLoading(false)
    }
  }

  async function updateStatus(id: number, status: string) {
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
        },
        body: JSON.stringify({
          status: status.toLowerCase(),
        }),
      })

      await loadOrders()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Status update failed')
    }
  }

  const shown = orders.filter(
    order =>
      filter === 'All' ||
      order.status.toLowerCase() === filter.toLowerCase()
  )

  const total = orders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  )

  const completed = orders.filter(
    order => order.status === 'completed'
  ).length

  const inProgress = orders.filter(
    order => ['confirmed', 'preparing', 'ready'].includes(order.status)
  ).length

  const formatStatus = (status: string) =>
    status.charAt(0).toUpperCase() + status.slice(1)

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>Orders Management</h1>
          <p>View and monitor restaurant customer orders.</p>
        </div>
      </div>

      <div className="module-stats">
        <div className="module-stat">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="module-stat">
          <span>Completed</span>
          <strong>{completed}</strong>
        </div>

        <div className="module-stat">
          <span>In Progress</span>
          <strong>{inProgress}</strong>
        </div>

        <div className="module-stat">
          <span>Order Value</span>
          <strong>Rs. {total.toLocaleString()}</strong>
        </div>
      </div>

      <div className="module-toolbar">
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="All">All</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="preparing">Preparing</option>
          <option value="ready">Ready</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="module-table-wrap">
        <table className="module-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Customer</th>
              <th>Order Type</th>
              <th>Total</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading orders...</td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={6}>{error}</td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={6}>No orders available.</td>
              </tr>
            ) : (
              shown.map(order => (
                <tr key={order.id}>
                  <td>{order.order_number}</td>
                  <td>{order.customer_name || 'Walk-in Customer'}</td>
                  <td>{order.order_type}</td>
                  <td>
                    Rs. {Number(order.total_amount).toLocaleString()}
                  </td>
                  <td>
                    <span className="module-status">
                      {formatStatus(order.status)}
                    </span>
                  </td>
                  <td>
                    <select
                      value={order.status}
                      onChange={e =>
                        updateStatus(order.id, e.target.value)
                      }
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="completed">Completed / Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="module-note">
        Orders are loaded from your restaurant database.
      </p>
    </section>
  )
}

export default Orders
