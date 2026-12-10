
import { useEffect, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type SettingRow = {
  id: number
  setting_key: string
  setting_value: string | null
}

function Settings() {
  const [restaurant, setRestaurant] = useState('RMS Restaurant')
  const [email, setEmail] = useState('admin@rms.local')
  const [phone, setPhone] = useState('0300-0000000')
  const [currency, setCurrency] = useState('PKR')
  const [tax, setTax] = useState('5')

  const [settingsRows, setSettingsRows] = useState<SettingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadSettings() {
      try {
        const result = await apiRequest('/settings')
        const rows: SettingRow[] = result.data || []

        if (cancelled) return

        setSettingsRows(rows)

        const saved: Record<string, string> = {}

        rows.forEach(row => {
          saved[row.setting_key] = row.setting_value || ''
        })

        if (saved.restaurant_name !== undefined)
          setRestaurant(saved.restaurant_name)

        if (saved.contact_email !== undefined)
          setEmail(saved.contact_email)

        if (saved.contact_phone !== undefined)
          setPhone(saved.contact_phone)

        if (saved.currency !== undefined)
          setCurrency(saved.currency)

        if (saved.tax_rate !== undefined)
          setTax(saved.tax_rate)

        setError('')
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load settings.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadSettings()

    return () => {
      cancelled = true
    }
  }, [])

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    setSaving(true)
    setMessage('')
    setError('')

    const values = [
      { setting_key: 'restaurant_name', setting_value: restaurant },
      { setting_key: 'contact_email', setting_value: email },
      { setting_key: 'contact_phone', setting_value: phone },
      { setting_key: 'currency', setting_value: currency },
      { setting_key: 'tax_rate', setting_value: tax }
    ]

    try {
      const updatedRows = await Promise.all(
        values.map(async setting => {
          const existing = settingsRows.find(
            row => row.setting_key === setting.setting_key
          )

          const result = existing
            ? await apiRequest(`/settings/${existing.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  setting_value: setting.setting_value
                })
              })
            : await apiRequest('/settings', {
                method: 'POST',
                body: JSON.stringify(setting)
              })

          return result.data as SettingRow
        })
      )

      setSettingsRows(previous => {
        const updated = [...previous]

        updatedRows.forEach(row => {
          const index = updated.findIndex(
            item => item.setting_key === row.setting_key
          )

          if (index >= 0) updated[index] = row
          else updated.push(row)
        })

        return updated
      })

      setMessage('Settings saved successfully to PostgreSQL.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save settings.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>System Settings</h1>
          <p>Configure basic restaurant and system preferences.</p>
        </div>
      </div>

      <form className="module-card" onSubmit={save}>
        <h3>Restaurant Information</h3>

        <div className="module-form">
          <label>
            Restaurant Name
            <input
              value={restaurant}
              onChange={e => setRestaurant(e.target.value)}
              required
            />
          </label>

          <label>
            Contact Email
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Contact Phone
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
            />
          </label>

          <label>
            Currency
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value)}
            >
              <option>PKR</option>
              <option>USD</option>
              <option>GBP</option>
              <option>AED</option>
            </select>
          </label>

          <label>
            Default Tax Rate (%)
            <input
              type="number"
              min="0"
              max="100"
              value={tax}
              onChange={e => setTax(e.target.value)}
            />
          </label>
        </div>

        <button
          className="module-button"
          type="submit"
          disabled={loading || saving || !!error}
        >
          {loading ? 'Loading...' : saving ? 'Saving...' : 'Save Settings'}
        </button>

        {message && (
          <p className="module-status good" style={{ marginLeft: 12 }}>
            {message}
          </p>
        )}

        {error && (
          <p className="module-status" style={{ marginLeft: 12 }}>
            {error}
          </p>
        )}
      </form>

      <div className="module-card">
        <h3>System Configuration</h3>

        <div className="overview-row">
          <span>Application</span>
          <strong>Restaurant Management System</strong>
        </div>

        <div className="overview-row">
          <span>Frontend</span>
          <strong>React + TypeScript</strong>
        </div>

        <div className="overview-row">
          <span>Backend status</span>
          <strong>Connected</strong>
        </div>

        <div className="overview-row">
          <span>Database</span>
          <strong>PostgreSQL</strong>
        </div>
      </div>

      <p className="module-note">
        Restaurant information and preferences are stored in the PostgreSQL database.
      </p>
    </section>
  )
}

export default Settings
