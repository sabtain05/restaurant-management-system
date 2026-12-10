
import { useEffect, useState } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Table = {
  id: number
  table_number: string
  capacity: number
  status: string
  location: string | null
}

const statuses = ['available', 'occupied', 'reserved', 'cleaning']

function TableManagement() {
  const [tables, setTables] = useState<Table[]>([])
  const [filter, setFilter] = useState('All')
  const [capacity, setCapacity] = useState('4')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function getTables() {
    return await apiRequest('/tables', {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
      },
    })
  }

  useEffect(() => {
    let ignore = false

    async function fetchInitialTables() {
      try {
        const data = await getTables()

        if (!ignore) {
          setTables(data.data || [])
          setError('')
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Failed to load tables.'
          )
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchInitialTables()

    return () => {
      ignore = true
    }
  }, [])

  async function loadTables() {
    try {
      const data = await getTables()
      setTables(data.data || [])
      setError('')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load tables.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function addTable() {
    setError('')
    setSuccess('')

    try {
      const highestNumber = Math.max(
        0,
        ...tables.map(t =>
          Number(t.table_number.match(/\d+/)?.[0] || 0)
        )
      )

      const nextNumber = highestNumber + 1

      await apiRequest('/tables', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
        },
        body: JSON.stringify({
          table_number: `T-${String(nextNumber).padStart(2, '0')}`,
          capacity: Number(capacity),
          status: 'available',
          location: 'Indoor',
        }),
      })

      setSuccess('Table added successfully!')
      await loadTables()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add table.'
      )
    }
  }

  async function updateStatus(id: number, status: string) {
    setError('')
    setSuccess('')

    try {
      await apiRequest(`/tables/${id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
        },
        body: JSON.stringify({ status }),
      })

      setSuccess('Table status updated successfully!')
      await loadTables()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update status.'
      )
    }
  }

  async function deleteTable(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this table?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await apiRequest(`/tables/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
        },
      })

      setSuccess('Table deleted successfully!')
      await loadTables()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete table.'
      )
    }
  }

  const shown = tables.filter(
    t => filter === 'All' || t.status === filter
  )

  const formatStatus = (status: string) =>
    status.charAt(0).toUpperCase() + status.slice(1)

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>Table Management</h1>
          <p>Monitor seating capacity and table availability.</p>
        </div>

        <button className="module-button" onClick={addTable}>
          + Add Table
        </button>
      </div>

      {error && (
        <p style={{ color: 'red', marginTop: '12px' }}>{error}</p>
      )}

      {success && (
        <p style={{ color: 'green', marginTop: '12px' }}>{success}</p>
      )}

      <div className="module-stats">
        {statuses.map(status => (
          <div className="module-stat" key={status}>
            <span>{formatStatus(status)} Tables</span>
            <strong>
              {tables.filter(t => t.status === status).length}
            </strong>
          </div>
        ))}
      </div>

      <div className="module-toolbar">
        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="All">All</option>
          {statuses.map(status => (
            <option key={status} value={status}>
              {formatStatus(status)}
            </option>
          ))}
        </select>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
          }}
        >
          New table capacity

          <select
            value={capacity}
            onChange={e => setCapacity(e.target.value)}
          >
            <option value="2">2 seats</option>
            <option value="4">4 seats</option>
            <option value="6">6 seats</option>
            <option value="8">8 seats</option>
          </select>
        </label>
      </div>

      <div className="module-table-wrap">
        <table className="module-table">
          <thead>
            <tr>
              <th>Table</th>
              <th>Capacity</th>
              <th>Status</th>
              <th>Change Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5}>Loading tables...</td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={5}>No tables available.</td>
              </tr>
            ) : (
              shown.map(table => (
                <tr key={table.id}>
                  <td>{table.table_number}</td>

                  <td>{table.capacity} seats</td>

                  <td>
                    <span className="module-status">
                      {formatStatus(table.status)}
                    </span>
                  </td>

                  <td>
                    <select
                      value={table.status}
                      onChange={e =>
                        updateStatus(table.id, e.target.value)
                      }
                    >
                      {statuses.map(status => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td>
                    <button onClick={() => deleteTable(table.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="module-note">
        Table information is now connected to PostgreSQL.
      </p>
    </section>
  )
}

export default TableManagement
