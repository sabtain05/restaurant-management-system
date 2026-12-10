
import { useEffect, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type Category = {
  id: number
  name: string
}

type Item = {
  id: number
  name: string
  category_id: number | null
  price: number
  is_available: boolean
  image_url?: string | null
  description?: string | null
  badge?: string | null
  is_featured?: boolean
  is_deal?: boolean
  original_price?: number | null
}

const defaultCategories = [
  'Deals & Combos',
  'Fast Food',
  'Pizza',
  'Desi Food',
  'Drinks & Extras',
]

function MenuManagement() {
  const [items, setItems] = useState<Item[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [badge, setBadge] = useState('')
  const [featured, setFeatured] = useState(false)
  const [isDeal, setIsDeal] = useState(false)
  const [originalPrice, setOriginalPrice] = useState('')
  const [category, setCategory] = useState('Deals & Combos')
  const [newCategory, setNewCategory] = useState('')
  const [price, setPrice] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const categoryOptions = Array.from(
    new Set([
      ...defaultCategories,
      ...categories.map(c => c.name),
    ])
  )

  async function getMenu() {
    const token = localStorage.getItem('rms_token')

    const headers = {
      Authorization: `Bearer ${token}`,
    }

    const [menuData, categoryData] = await Promise.all([
      apiRequest('/menu', { headers }),
      apiRequest('/categories', { headers }),
    ])

    return {
      items: menuData.data as Item[],
      categories: categoryData.data as Category[],
    }
  }

  useEffect(() => {
    let ignore = false

    async function fetchInitialMenu() {
      try {
        const data = await getMenu()

        if (!ignore) {
          setItems(data.items)
          setCategories(data.categories)
          setError('')
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Failed to load menu.'
          )
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    fetchInitialMenu()

    return () => {
      ignore = true
    }
  }, [])

  async function loadMenu() {
    try {
      const data = await getMenu()

      setItems(data.items)
      setCategories(data.categories)
      setError('')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load menu.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Choose a JPG, PNG or WebP image.'); return }
    if (file.size > 4 * 1024 * 1024) { setError('Image must be smaller than 4 MB.'); return }
    setSaving(true)
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read image.'))
        reader.onerror = () => reject(new Error('Unable to read image.'))
        reader.readAsDataURL(file)
      })
      const result = await apiRequest('/uploads/menu/image', { method: 'POST', body: JSON.stringify({ dataUrl }) })
      setImageUrl(result.imageUrl)
      setSuccess('Food image uploaded successfully.')
      setError('')
    } catch (err) { setError(err instanceof Error ? err.message : 'Image upload failed.') }
    finally { setSaving(false) }
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      setSaving(true)

      const token = localStorage.getItem('rms_token')
      const headers = {
        Authorization: `Bearer ${token}`,
      }

      let selectedCategory: Category | undefined = categories.find(
        c => c.name.toLowerCase() === category.toLowerCase()
      )

      if (!selectedCategory) {
        const categoryResult = await apiRequest('/categories', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            name: category,
            is_active: true,
          }),
        })

        const newCategory: Category = categoryResult.data

        selectedCategory = newCategory
        setCategories(old => [...old, newCategory])
      }

      if (!selectedCategory) {
        throw new Error('Unable to find or create the selected category.')
      }

      await apiRequest('/menu', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          category_id: selectedCategory.id,
          price: Number(price),
          description: description.trim(),
          image_url: imageUrl.trim() || null,
          is_available: true,
          badge: badge || null,
          is_featured: featured,
          is_deal: isDeal,
          original_price: originalPrice ? Number(originalPrice) : null,
        }),
      })

      setName('')
      setDescription('')
      setPrice('')
      setImageUrl('')
      setBadge('')
      setFeatured(false)
      setIsDeal(false)
      setOriginalPrice('')
      setSuccess('Menu item added successfully!')

      await loadMenu()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to add menu item.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(item: Item) {
    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('rms_token')

      await apiRequest(`/menu/${item.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_available: !item.is_available,
        }),
      })

      setSuccess('Availability updated successfully!')
      await loadMenu()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update availability.'
      )
    }
  }

  async function addCategory() {
    const categoryName = newCategory.trim()
    if (!categoryName) return
    try {
      const result = await apiRequest('/categories', { method: 'POST', body: JSON.stringify({ name: categoryName, is_active: true }) })
      setCategories(old => [...old, result.data])
      setCategory(categoryName)
      setNewCategory('')
      setSuccess('Category created successfully.')
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to create category.') }
  }

  async function editItem(item: Item) {
    const nextName = window.prompt('Food name:', item.name)
    if (nextName === null || !nextName.trim()) return
    const nextDescription = window.prompt('Description:', item.description || '')
    if (nextDescription === null) return
    const nextPrice = window.prompt('Price in PKR:', String(item.price))
    if (nextPrice === null || !Number.isFinite(Number(nextPrice)) || Number(nextPrice) < 0) return
    const nextImage = window.prompt('Food image URL:', item.image_url || '')
    if (nextImage === null) return
    const nextBadge = window.prompt('Badge (POPULAR, BEST SELLER, NEW, SPECIAL, or blank):', item.badge || '')
    if (nextBadge === null) return
    const nextOriginal = window.prompt('Original price (optional):', item.original_price == null ? '' : String(item.original_price))
    if (nextOriginal === null) return
    const nextFeatured = window.confirm('Mark this item as featured?')
    const nextDeal = window.confirm('Mark this item as a deal?')
    try {
      await apiRequest(`/menu/${item.id}`, { method: 'PATCH', body: JSON.stringify({ name: nextName.trim(), description: nextDescription, price: Number(nextPrice), image_url: nextImage.trim() || null, badge: nextBadge.trim() || null, original_price: nextOriginal.trim() ? Number(nextOriginal) : null, is_featured: nextFeatured, is_deal: nextDeal }) })
      setSuccess('Menu item updated successfully!')
      await loadMenu()
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update menu item.') }
  }

  async function deleteItem(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this menu item?'
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      const token = localStorage.getItem('rms_token')

      await apiRequest(`/menu/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      setSuccess('Menu item deleted successfully!')
      await loadMenu()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete menu item.'
      )
    }
  }

  const shown = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <section className="module-page">
      <div className="module-heading">
        <div>
          <h1>Menu Management</h1>
          <p>Add menu products and manage availability.</p>
        </div>
      </div>

      <div className="module-card">
        <h3>Add Menu Item</h3>

        <form className="module-form" onSubmit={add}>
          <label>
            Item Name
            <input
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Club Sandwich"
            />
          </label>

          <label>
            Description
            <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Freshly prepared with..." />
          </label>

          <label>
            Category
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categoryOptions.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label>
            Price (PKR)
            <input
              required
              type="number"
              min="1"
              value={price}
              onChange={e => setPrice(e.target.value)}
            />
          </label>
          <label>
            Badge
            <select value={badge} onChange={e => setBadge(e.target.value)}><option value="">No badge</option><option value="POPULAR">Popular</option><option value="BEST SELLER">Best Seller</option><option value="NEW">New</option><option value="SPECIAL">Special</option></select>
          </label>
          <label>
            Original Price (optional, PKR)
            <input type="number" min="0" value={originalPrice} onChange={e => setOriginalPrice(e.target.value)} />
          </label>
          <label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" checked={featured} onChange={e=>setFeatured(e.target.checked)} /> Featured item</label>
          <label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" checked={isDeal} onChange={e=>setIsDeal(e.target.checked)} /> Special deal</label>
          <label>
            Upload Food Image (JPG, PNG, WebP · max 4 MB)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void uploadImage(e.target.files?.[0])} />
          </label>
          <label>
            Or Food Image URL
            <input
              type="url"
              value={imageUrl}
              onChange={e => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
            />
          </label>

          <div style={{ alignSelf: 'end' }}>
            <button className="module-button" disabled={saving}>
              {saving ? 'Saving...' : 'Add Item'}
            </button>
          </div>
        </form>
        <div className="module-toolbar" style={{marginTop:16}}>
          <input value={newCategory} onChange={e=>setNewCategory(e.target.value)} placeholder="Create a new menu category" />
          <button type="button" className="module-button secondary" onClick={addCategory}>Add Category</button>
        </div>
      </div>

      {error && (
        <p style={{ color: 'red', marginTop: '12px' }}>{error}</p>
      )}

      {success && (
        <p style={{ color: 'green', marginTop: '12px' }}>{success}</p>
      )}

      <div className="module-toolbar">
        <input
          placeholder="Search menu..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      <div className="module-table-wrap">
        <table className="module-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Price</th>
              <th>Photo</th>
              <th>Availability</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading menu items...</td>
              </tr>
            ) : shown.length === 0 ? (
              <tr>
                <td colSpan={6}>No menu items available.</td>
              </tr>
            ) : (
              shown.map(item => {
                const itemCategory = categories.find(
                  c => c.id === item.category_id
                )

                return (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{itemCategory?.name || 'Other'}</td>
                    <td>
                      Rs. {Number(item.price).toLocaleString()}
                    </td>
                    <td>{item.image_url ? <a href={item.image_url} target="_blank" rel="noreferrer">View image</a> : 'Auto photo'}</td>
                    <td>
                      <span
                        className={`module-status ${
                          item.is_available ? 'good' : 'bad'
                        }`}
                      >
                        {item.is_available ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => editItem(item)}>Edit</button>{' '}
                      <button
                        onClick={() => toggleAvailability(item)}
                      >
                        Toggle
                      </button>{' '}
                      <button onClick={() => deleteItem(item.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="module-note">
        Menu items are now connected to PostgreSQL.
      </p>
    </section>
  )
}

export default MenuManagement
