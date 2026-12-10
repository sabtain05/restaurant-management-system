import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import './ModuleStyles.css'
import { apiRequest } from './api'

type MenuItem = { id: number | string; name: string; description?: string; price: number | string; is_available: boolean; image_url?: string | null; category_id?: number | string | null }
type CartItem = { item: MenuItem; quantity: number }
type Order = { id: number | string; order_number: string; order_type: string; status: string; payment_status: string; total_amount: number | string; created_at: string; customer_name?: string; items?: { item_name: string; quantity: number }[] }
type Props = { activePage: string; user: { id?: number | string; name?: string; full_name?: string; email?: string }; onNavigate: (page: string) => void }

const foodCategories = ['All', 'Burgers', 'Pizza', 'Pasta', 'Chicken', 'Sides', 'Desserts', 'Drinks']
const foodPhotos: { words: string[]; image: string; category: string }[] = [
  { words: ['burger', 'beef', 'zinger', 'cheese'], category: 'Burgers', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=90' },
  { words: ['pizza'], category: 'Pizza', image: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=1000&q=90' },
  { words: ['pasta', 'spaghetti', 'alfredo', 'macaroni'], category: 'Pasta', image: 'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?auto=format&fit=crop&w=1000&q=90' },
  { words: ['chicken', 'wings', 'tikka', 'grill'], category: 'Chicken', image: 'https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=1000&q=90' },
  { words: ['fries', 'side', 'nachos', 'salad'], category: 'Sides', image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=1000&q=90' },
  { words: ['cake', 'brownie', 'dessert', 'ice cream'], category: 'Desserts', image: 'https://images.unsplash.com/photo-1563729784474-d77dbb933a9e?auto=format&fit=crop&w=1000&q=90' },
  { words: ['coffee', 'juice', 'drink', 'shake', 'tea'], category: 'Drinks', image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=1000&q=90' },
]
function getFoodPresentation(item: MenuItem) {
  const name = `${item.name} ${item.description || ''}`.toLowerCase()
  const match = foodPhotos.find(photo => photo.words.some(word => name.includes(word)))
  return {
    category: match?.category || 'Chef Specials',
    image: item.image_url || match?.image || 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=90'
  }
}

const money = (value: number | string) => `Rs. ${Number(value || 0).toLocaleString()}`
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('rms_token') || ''}` })

function CustomerPortal({ activePage, user, onNavigate }: Props) {
  const [menu, setMenu] = useState<MenuItem[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [orderType, setOrderType] = useState('takeaway')
  const [customerName, setCustomerName] = useState(user.name || user.full_name || '')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [menuResult, orderResult] = await Promise.all([
        apiRequest('/menu', { headers: headers() }),
        apiRequest('/orders', { headers: headers() }),
      ])
      setMenu((menuResult.data || []).filter((item: MenuItem) => item.is_available))
      setOrders(orderResult.data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customer data.')
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    let cancelled = false
    const start = async () => {
      await Promise.resolve()
      if (!cancelled) await load()
    }
    void start()
    return () => { cancelled = true }
  }, [load])

  const total = useMemo(() => cart.reduce((sum, row) => sum + Number(row.item.price) * row.quantity, 0), [cart])
  const filteredMenu = menu.filter(item => {
    const matchesSearch = `${item.name} ${item.description || ''}`.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = selectedCategory === 'All' || getFoodPresentation(item).category === selectedCategory
    return matchesSearch && matchesCategory
  })
  const activeOrders = orders.filter(order => !['completed', 'cancelled'].includes(order.status))

  function add(item: MenuItem) {
    setCart(current => {
      const found = current.find(row => String(row.item.id) === String(item.id))
      return found
        ? current.map(row => String(row.item.id) === String(item.id) ? { ...row, quantity: row.quantity + 1 } : row)
        : [...current, { item, quantity: 1 }]
    })
    setSuccess(`${item.name} added to cart.`)
    setError('')
  }

  function changeQuantity(id: number | string, quantity: number) {
    setCart(current => quantity <= 0
      ? current.filter(row => String(row.item.id) !== String(id))
      : current.map(row => String(row.item.id) === String(id) ? { ...row, quantity } : row))
  }

  async function placeOrder(event: FormEvent) {
    event.preventDefault()
    if (!cart.length) { setError('Your cart is empty.'); return }
    if (!customerName.trim()) { setError('Enter your name.'); return }
    setBusy(true); setError(''); setSuccess('')
    try {
      await apiRequest('/orders', {
        method: 'POST', headers: headers(),
        body: JSON.stringify({
          orderType, customerName: customerName.trim(), customerPhone: phone.trim(),
          notes: notes.trim(), items: cart.map(row => ({ menuItemId: row.item.id, quantity: row.quantity }))
        })
      })
      setCart([]); setNotes(''); setSuccess('Your order has been placed successfully.')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place your order.')
    } finally { setBusy(false) }
  }

  const title = activePage
  return (
    <section className="module-page">
      <div className="module-heading">
        <div><h1>{title}</h1><p>Order food, manage your cart and follow your restaurant orders.</p></div>
        <button className="module-button secondary" onClick={() => { setLoading(true); void load() }}>Refresh</button>
      </div>
      {error && <p className="employee-alert error">{error}</p>}
      {success && <p className="employee-alert success">{success}</p>}
      {loading ? <p className="employee-loading">Loading customer portal...</p> : (
        <>
          {activePage === 'Dashboard' && <>
            <div className="module-stats">
              <div className="module-stat"><span>Available Menu Items</span><strong>{menu.length}</strong></div>
              <div className="module-stat"><span>Items in Cart</span><strong>{cart.reduce((s, r) => s + r.quantity, 0)}</strong></div>
              <div className="module-stat"><span>Active Orders</span><strong>{activeOrders.length}</strong></div>
              <div className="module-stat"><span>Total Orders</span><strong>{orders.length}</strong></div>
            </div>
            <div className="module-card"><h3>Welcome, {customerName || 'Customer'}!</h3><p>Browse the menu, place an order and track its progress here.</p><button className="module-button" onClick={() => onNavigate('Browse Menu')}>Browse Menu</button></div>
            <h3>Recent Orders</h3><OrdersTable orders={orders.slice(0, 5)} />
          </>}
          {activePage === 'Browse Menu' && <>
            <div className="customer-menu-hero">
              <div className="customer-menu-hero-copy">
                <span className="customer-eyebrow">FRESH FROM OUR KITCHEN</span>
                <h2>Good food.<br/><em>Great moments.</em></h2>
                <p>Discover handcrafted favourites, prepared fresh and served with care.</p>
                <button className="module-button" onClick={() => document.getElementById('customer-food-menu')?.scrollIntoView({ behavior: 'smooth' })}>Explore the menu <span>↘</span></button>
              </div>
              <div className="customer-menu-hero-image" role="img" aria-label="Freshly prepared restaurant meal" />
              <div className="customer-hero-stamp">MADE<br/>FRESH<br/><b>DAILY</b></div>
            </div>
            <div className="customer-menu-heading" id="customer-food-menu">
              <div><span className="customer-eyebrow">OUR MENU</span><h2>Find your favourite</h2><p>Choose from our freshly prepared selection.</p></div>
              <span className="customer-menu-count">{menu.length} available items</span>
            </div>
            <div className="customer-menu-tools">
              <div className="customer-search"><span>⌕</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search dishes, ingredients..." /></div>
              <div className="customer-category-list">{foodCategories.map(item => <button key={item} className={selectedCategory === item ? 'selected' : ''} onClick={() => setSelectedCategory(item)}>{item}</button>)}</div>
            </div>
            <div className="customer-food-grid">{filteredMenu.map(item => {
              const presentation = getFoodPresentation(item)
              return <article className="customer-food-card" key={item.id}>
                <div className="customer-food-image"><img src={presentation.image} alt={item.name} loading="lazy" /><span>{presentation.category}</span><button aria-label={`Add ${item.name} to cart`} onClick={() => add(item)}>+</button></div>
                <div className="customer-food-info"><div><h3>{item.name}</h3><strong>{money(item.price)}</strong></div><p>{item.description || 'Freshly prepared with quality ingredients.'}</p><button className="customer-add-button" onClick={() => add(item)}>Add to order <span>＋</span></button></div>
              </article>
            })}</div>
            {!filteredMenu.length && <p className="module-empty">No matching menu items found. Try another category or search term.</p>}
          </>}
          {activePage === 'Shopping Cart' && <>
            <div className="module-table-wrap"><table className="module-table"><thead><tr><th>Item</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Action</th></tr></thead><tbody>
              {cart.length ? cart.map(row => <tr key={row.item.id}><td>{row.item.name}</td><td>{money(row.item.price)}</td><td><input aria-label="Quantity" type="number" min="0" value={row.quantity} style={{ width: 75 }} onChange={e => changeQuantity(row.item.id, Number(e.target.value))} /></td><td>{money(Number(row.item.price) * row.quantity)}</td><td><button onClick={() => changeQuantity(row.item.id, 0)}>Remove</button></td></tr>) : <tr><td colSpan={5}>Your cart is empty.</td></tr>}
            </tbody></table></div>
            <div className="module-card"><h3>Cart Total: {money(total)}</h3><button className="module-button" disabled={!cart.length} onClick={() => onNavigate('Place Order')}>Continue to Checkout</button></div>
          </>}
          {activePage === 'Place Order' && <div className="module-card"><h3>Checkout</h3>{cart.length === 0 ? <p>Your cart is empty. Add items from Browse Menu first.</p> : <form className="module-form" onSubmit={placeOrder}>
            <label>Customer Name<input required value={customerName} onChange={e => setCustomerName(e.target.value)} /></label>
            <label>Phone Number<input value={phone} onChange={e => setPhone(e.target.value)} placeholder="03xx-xxxxxxx" /></label>
            <label>Order Type<select value={orderType} onChange={e => setOrderType(e.target.value)}><option value="takeaway">Takeaway</option><option value="delivery">Delivery</option></select></label>
            <label>Special Instructions<input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional" /></label>
            <div><strong>Order Total: {money(total)}</strong><p className="module-note">Payment will be recorded by restaurant staff.</p></div>
            <button className="module-button" disabled={busy}>{busy ? 'Placing Order...' : 'Confirm & Place Order'}</button>
          </form>}</div>}
          {activePage === 'Order Tracking' && <><div className="module-stats"><div className="module-stat"><span>Orders in Progress</span><strong>{activeOrders.length}</strong></div><div className="module-stat"><span>Completed Orders</span><strong>{orders.filter(o => o.status === 'completed').length}</strong></div></div><OrdersTable orders={orders} /></>}
          {activePage === 'My Profile & Order History' && <>
            <div className="module-card"><h3>My Profile</h3><div className="employee-profile-grid"><p><span>Full Name</span><b>{user.name || user.full_name || 'Customer'}</b></p><p><span>Email</span><b>{user.email || '—'}</b></p><p><span>Account Type</span><b>Customer</b></p></div></div>
            <h3>Order History</h3><OrdersTable orders={orders} />
          </>}
        </>
      )}
    </section>
  )
}

function OrdersTable({ orders }: { orders: Order[] }) {
  return <div className="module-table-wrap"><table className="module-table"><thead><tr><th>Order</th><th>Date</th><th>Type</th><th>Status</th><th>Payment</th><th>Total</th></tr></thead><tbody>
    {orders.length ? orders.map(order => <tr key={order.id}><td>{order.order_number}</td><td>{new Date(order.created_at).toLocaleDateString()}</td><td>{order.order_type}</td><td><span className="module-status">{order.status}</span></td><td>{order.payment_status}</td><td>{money(order.total_amount)}</td></tr>) : <tr><td colSpan={6}>No orders found.</td></tr>}
  </tbody></table></div>
}
export default CustomerPortal
