
import { useEffect, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Stock = {
  id: number
  name: string
  category: string
  quantity: number
  unit: string
  reorder_level: number
  supplier: string
}

function Inventory() {
  const [stock, setStock] = useState<Stock[]>([])
  const [name, setName] = useState('')
  const [category, setCategory] = useState('General')
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('kg')
  const [reorder, setReorder] = useState('5')
  const [supplier, setSupplier] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const headers = {
    Authorization: `Bearer ${localStorage.getItem('rms_token')}`
  }

  async function loadStock() {
    try {
      setError('')
      const result = await apiRequest('/inventory', { headers })
      setStock(result.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inventory')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    async function fetchStock() {
      try {
        const result = await apiRequest('/inventory', {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('rms_token')}`
          }
        })

        if (!cancelled) {
          setStock(result.data || [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load inventory')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchStock()

    return () => {
      cancelled = true
    }
  }, [])

  const low = stock.filter(
    s => Number(s.quantity) <= Number(s.reorder_level)
  ).length

  async function add(e: FormEvent) {
    e.preventDefault()
    setError('')
    setMessage('')

    try {
      await apiRequest('/inventory', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          category,
          quantity: Number(quantity),
          unit,
          reorder_level: Number(reorder),
          supplier
        })
      })

      setName('')
      setCategory('General')
      setQuantity('')
      setUnit('kg')
      setReorder('5')
      setSupplier('')
      setMessage('Stock item added successfully!')

      await loadStock()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add stock')
    }
  }

  async function adjust(id: number, change: number) {
    setError('')
    setMessage('')

    const item = stock.find(s => Number(s.id) === Number(id))

    if (!item) return

    const newQuantity = Math.max(
      0,
      Number(item.quantity) + change
    )

    try {
      await apiRequest(`/inventory/${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          quantity: newQuantity
        })
      })

      await loadStock()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to adjust stock')
    }
  }

  return (
    <section className="module-page">

      <div className="module-heading">
        <div>
          <h1>Inventory Management</h1>
          <p>Monitor stock levels and supplier information.</p>
        </div>
      </div>

      <div className="module-stats">

        <div className="module-stat">
          <span>Stock Items</span>
          <strong>{stock.length}</strong>
        </div>

        <div className="module-stat">
          <span>Low Stock Items</span>
          <strong>{low}</strong>
        </div>

        <div className="module-stat">
          <span>Suppliers</span>
          <strong>
            {new Set(stock.map(s => s.supplier).filter(Boolean)).size}
          </strong>
        </div>

        <div className="module-stat">
          <span>Out of Stock</span>
          <strong>
            {stock.filter(s => Number(s.quantity) === 0).length}
          </strong>
        </div>

      </div>

      <div className="module-card">

        <h3>Add Stock Item</h3>

        <form className="module-form" onSubmit={add}>

          <label>
            Item Name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </label>

          <label>
            Category
            <input
              required
              value={category}
              onChange={e => setCategory(e.target.value)}
            />
          </label>

          <label>
            Quantity
            <input
              required
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
            />
          </label>

          <label>
            Unit
            <select
              value={unit}
              onChange={e => setUnit(e.target.value)}
            >
              <option>kg</option>
              <option>litres</option>
              <option>pcs</option>
              <option>packs</option>
            </select>
          </label>

          <label>
            Reorder Level
            <input
              required
              type="number"
              min="0"
              step="any"
              value={reorder}
              onChange={e => setReorder(e.target.value)}
            />
          </label>

          <label>
            Supplier
            <input
              required
              value={supplier}
              onChange={e => setSupplier(e.target.value)}
            />
          </label>

          <div style={{ alignSelf: 'end' }}>
            <button className="module-button" type="submit">
              Add Stock
            </button>
          </div>

        </form>

        {message && <p>{message}</p>}
        {error && <p style={{ color: 'red' }}>{error}</p>}

      </div>

      <div className="module-table-wrap">

        <table className="module-table">

          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Reorder Level</th>
              <th>Supplier</th>
              <th>Status</th>
              <th>Adjust</th>
            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td colSpan={7}>Loading inventory...</td>
              </tr>
            ) : stock.length === 0 ? (
              <tr>
                <td colSpan={7}>No inventory items available.</td>
              </tr>
            ) : (
              stock.map(s => (
                <tr key={s.id}>

                  <td>{s.name}</td>

                  <td>{s.category}</td>

                  <td>{s.quantity} {s.unit}</td>

                  <td>{s.reorder_level} {s.unit}</td>

                  <td>{s.supplier}</td>

                  <td>
                    <span
                      className={`module-status ${
                        Number(s.quantity) === 0
                          ? 'bad'
                          : Number(s.quantity) <= Number(s.reorder_level)
                            ? 'warn'
                            : 'good'
                      }`}
                    >
                      {Number(s.quantity) === 0
                        ? 'Out of Stock'
                        : Number(s.quantity) <= Number(s.reorder_level)
                          ? 'Low Stock'
                          : 'In Stock'}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      onClick={() => adjust(s.id, 1)}
                    >
                      +1
                    </button>

                    {' '}

                    <button
                      type="button"
                      onClick={() => adjust(s.id, -1)}
                    >
                      -1
                    </button>
                  </td>

                </tr>
              ))
            )}

          </tbody>

        </table>

      </div>

      <p className="module-note">
        Inventory and supplier records are stored in PostgreSQL.
      </p>

    </section>
  )
}

export default Inventory
