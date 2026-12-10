
import { useEffect, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Emp = {
  id: number
  full_name: string
  job_title: string
  email: string
  status: string
}

const statuses = ['active', 'on_leave', 'inactive']

function getHeaders() {
  return {
    Authorization: `Bearer ${localStorage.getItem('rms_token')}`,
  }
}

function Employees() {
  const [rows, setRows] = useState<Emp[]>([])
  const [name, setName] = useState('')
  const [role, setRole] = useState('Waiter')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let ignore = false

    async function fetchEmployees() {
      try {
        const data = await apiRequest('/employees', {
          headers: getHeaders(),
        })

        if (!ignore) {
          setRows(data.data || [])
          setError('')
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Failed to load employees.'
          )
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchEmployees()

    return () => {
      ignore = true
    }
  }, [])

  async function loadEmployees() {
    try {
      const data = await apiRequest('/employees', {
        headers: getHeaders(),
      })

      setRows(data.data || [])
      setError('')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load employees.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      setSaving(true)

      await apiRequest('/employees', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          full_name: name,
          job_title: role,
          email,
          status: 'active',
        }),
      })

      setName('')
      setEmail('')
      setRole('Waiter')
      setSuccess('Employee added successfully!')

      await loadEmployees()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add employee.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(id: number, status: string) {
    setError('')
    setSuccess('')

    try {
      await apiRequest(`/employees/${id}`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status }),
      })

      setSuccess('Employee status updated successfully!')
      await loadEmployees()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update employee status.'
      )
    }
  }

  async function deleteEmployee(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this employee?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await apiRequest(`/employees/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      })

      setSuccess('Employee deleted successfully!')
      await loadEmployees()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete employee.'
      )
    }
  }

  function formatStatus(status: string) {
    return status === 'on_leave'
      ? 'On Leave'
      : status.charAt(0).toUpperCase() + status.slice(1)
  }

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>Employees Management</h1>
          <p>Maintain employee records and work status.</p>
        </div>
      </div>

      {error && (
        <p style={{ color: 'red', marginTop: '12px' }}>{error}</p>
      )}

      {success && (
        <p style={{ color: 'green', marginTop: '12px' }}>{success}</p>
      )}

      <div className="module-card">
        <h3>Add Employee</h3>

        <form className="module-form" onSubmit={add}>
          <label>
            Full Name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>

          <label>
            Role
            <select value={role} onChange={e => setRole(e.target.value)}>
              <option>Waiter</option>
              <option>Chef</option>
              <option>Cashier</option>
              <option>Receptionist</option>
              <option>Kitchen Assistant</option>
              <option>Manager</option>
            </select>
          </label>

          <label>
            Email
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </label>

          <div style={{ alignSelf: 'end' }}>
            <button className="module-button" disabled={saving}>
              {saving ? 'Saving...' : 'Save Employee'}
            </button>
          </div>
        </form>
      </div>

      <div className="module-table-wrap">
        <table className="module-table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Role</th>
              <th>Email</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading employees...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6}>No employees available.</td>
              </tr>
            ) : (
              rows.map(employee => (
                <tr key={employee.id}>
                  <td>EMP-{employee.id}</td>
                  <td>{employee.full_name}</td>
                  <td>{employee.job_title}</td>
                  <td>{employee.email}</td>
                  <td>
                    <span className="module-status">
                      {formatStatus(employee.status)}
                    </span>
                  </td>
                  <td>
                    <select
                      value={employee.status}
                      onChange={e =>
                        updateStatus(employee.id, e.target.value)
                      }
                    >
                      {statuses.map(status => (
                        <option key={status} value={status}>
                          {formatStatus(status)}
                        </option>
                      ))}
                    </select>{' '}
                    <button onClick={() => deleteEmployee(employee.id)}>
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
        Employee records are now connected to PostgreSQL.
      </p>
    </section>
  )
}

export default Employees
