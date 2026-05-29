import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const DEMO_RESTAURANTS = [
  {
    id: 1, name: 'Sharma Dhaba', emoji: '🍛', type: 'restaurant', rating: '4.2',
    time: '25 min', veg: true,
    menu: [
      { cat: 'Thali & Rice', items: [
        { id: 1, name: 'Rajasthani Thali', desc: 'Dal, sabzi, roti, rice, pickle', price: 120 },
        { id: 2, name: 'Dal Bati Churma', desc: 'Traditional Rajasthani special', price: 140 },
        { id: 3, name: 'Veg Pulao', desc: 'Fragrant rice with vegetables', price: 90 },
      ]},
      { cat: 'Snacks', items: [
        { id: 4, name: 'Kachori (4 pcs)', desc: 'Crispy with spiced filling', price: 40 },
        { id: 5, name: 'Samosa (2 pcs)', desc: 'Fried with green chutney', price: 30 },
      ]}
    ]
  },
  {
    id: 2, name: 'Geeta Tiffin', emoji: '🥘', type: 'home', rating: '4.8',
    time: '20 min', veg: true,
    menu: [
      { cat: 'Daily Tiffin', items: [
        { id: 6, name: 'Full Tiffin (lunch)', desc: 'Roti, dal, sabzi, salad', price: 80 },
        { id: 7, name: 'Half Tiffin', desc: 'Roti + sabzi only', price: 50 },
        { id: 8, name: 'Sunday Special Thali', desc: 'Extra items on weekends', price: 110 },
      ]}
    ]
  },
  {
    id: 3, name: 'Swad Restaurant', emoji: '🍜', type: 'restaurant', rating: '4.0',
    time: '30 min', veg: false,
    menu: [
      { cat: 'Main Course', items: [
        { id: 9, name: 'Paneer Butter Masala', desc: 'Creamy tomato gravy', price: 130 },
        { id: 10, name: 'Dal Makhani', desc: 'Slow-cooked black lentils', price: 110 },
        { id: 11, name: 'Mix Veg', desc: 'Seasonal vegetables', price: 100 },
      ]},
      { cat: 'Bread', items: [
        { id: 12, name: 'Tandoori Roti', desc: 'Fresh from tandoor', price: 15 },
        { id: 13, name: 'Butter Naan', desc: 'Soft and fluffy', price: 25 },
      ]}
    ]
  },
  {
    id: 4, name: "Maa Ki Rasoi", emoji: '🫕', type: 'home', rating: '4.9',
    time: '15 min', veg: true,
    menu: [
      { cat: 'Home Cooked', items: [
        { id: 14, name: 'Ghar Ka Khana', desc: "Whatever maa cooked today", price: 70 },
        { id: 15, name: 'Khichdi + Kadhi', desc: 'Comfort food, daily special', price: 60 },
      ]}
    ]
  }
]

export default function CustomerTab() {
  const [view, setView] = useState('home')
  const [filter, setFilter] = useState('all')
  const [selectedRest, setSelectedRest] = useState(null)
  const [cart, setCart] = useState({})
  const [payMethod, setPayMethod] = useState('upi')
  const [form, setForm] = useState({ name: '', phone: '', address: '' })
  const [placing, setPlacing] = useState(false)

  const filtered = DEMO_RESTAURANTS.filter(r => {
    if (filter === 'restaurant') return r.type === 'restaurant'
    if (filter === 'home') return r.type === 'home'
    if (filter === 'veg') return r.veg
    if (filter === 'tiffin') return r.type === 'home'
    return true
  })

  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    for (const r of DEMO_RESTAURANTS) {
      for (const sec of r.menu) {
        const item = sec.items.find(i => i.id === parseInt(id))
        if (item) return sum + item.price * qty
      }
    }
    return sum
  }, 0)

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0)

  function openRest(r) {
    setSelectedRest(r)
    setCart({})
    setView('menu')
  }

  function changeQty(itemId, delta) {
    setCart(prev => {
      const cur = prev[itemId] || 0
      const next = Math.max(0, cur + delta)
      if (next === 0) {
        const { [itemId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [itemId]: next }
    })
  }

  async function placeOrder() {
    if (!form.name || !form.phone || !form.address) {
      toast.error('Please fill in all details')
      return
    }
    setPlacing(true)
    const items = []
    Object.entries(cart).forEach(([id, qty]) => {
      for (const sec of selectedRest.menu) {
        const item = sec.items.find(i => i.id === parseInt(id))
        if (item) items.push({ name: item.name, qty, price: item.price })
      }
    })
    try {
      const { error } = await supabase.from('orders').insert({
        restaurant_id: selectedRest.id,
        restaurant_name: selectedRest.name,
        customer_name: form.name,
        customer_phone: form.phone,
        customer_address: form.address,
        items: JSON.stringify(items),
        total: cartTotal,
        payment_method: payMethod,
        status: 'new'
      })
      if (error) throw error
      setView('success')
    } catch (err) {
      toast.error('Order failed. Please try again.')
      console.error(err)
    } finally {
      setPlacing(false)
    }
  }

  if (view === 'success') return (
    <div className="success-screen fade-up">
      <div className="success-icon">✓</div>
      <div className="success-title">Order Placed!</div>
      <div className="success-sub">
        Your order from {selectedRest?.name} is confirmed.<br />
        You'll get a WhatsApp update shortly on {form.phone}.
      </div>
      <button className="place-btn" style={{ maxWidth: 240 }} onClick={() => { setView('home'); setCart({}); setForm({ name:'', phone:'', address:'' }) }}>
        Order more food
      </button>
    </div>
  )

  if (view === 'order') return (
    <div className="fade-up">
      <button className="back-btn" onClick={() => setView('menu')}>← Back to menu</button>
      <div className="form-section">
        <div className="form-section-title">Delivery details</div>
        <label className="form-label">Full name</label>
        <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ramesh Sharma" />
        <label className="form-label">WhatsApp number</label>
        <input className="form-input" type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 98765 43210" />
        <label className="form-label">Delivery address</label>
        <input className="form-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="House no, mohalla, Ladnun" />
        <label className="form-label">Payment method</label>
        <div className="pay-opts">
          <div className={`pay-opt ${payMethod === 'upi' ? 'active' : ''}`} onClick={() => setPayMethod('upi')}>📱 UPI</div>
          <div className={`pay-opt ${payMethod === 'cod' ? 'active' : ''}`} onClick={() => setPayMethod('cod')}>💵 Cash on delivery</div>
        </div>
        <div className="order-summary-box">
          {Object.entries(cart).map(([id, qty]) => {
            for (const sec of selectedRest.menu) {
              const item = sec.items.find(i => i.id === parseInt(id))
              if (item) return <div key={id}>{item.name} × {qty} = ₹{item.price * qty}</div>
            }
            return null
          })}
          <div className="order-summary-total">Total: ₹{cartTotal}</div>
        </div>
        <button className="place-btn" onClick={placeOrder} disabled={placing}>
          {placing ? 'Placing order...' : `Place order — ₹${cartTotal}`}
        </button>
      </div>
    </div>
  )

  if (view === 'menu' && selectedRest) return (
    <div className="fade-up">
      <button className="back-btn" onClick={() => setView('home')}>← All restaurants</button>
      <div className="rest-hero">
        <span className="rest-hero-emoji">{selectedRest.emoji}</span>
        <div>
          <div className="rest-hero-name">{selectedRest.name}</div>
          <div className="rest-hero-meta">⭐ {selectedRest.rating} · {selectedRest.time} · {selectedRest.veg ? '🟢 Pure veg' : 'Veg & non-veg'}</div>
        </div>
      </div>
      {selectedRest.menu.map(section => (
        <div key={section.cat}>
          <div className="menu-cat-label">{section.cat}</div>
          {section.items.map(item => (
            <div className="menu-item" key={item.id}>
              <div>
                <div className="item-name">{item.name}</div>
                <div className="item-desc">{item.desc}</div>
              </div>
              <div className="item-right">
                <div className="item-price">₹{item.price}</div>
                <div className="qty-ctrl">
                  <button className="qty-btn" onClick={() => changeQty(item.id, -1)}>−</button>
                  <span className="qty-num">{cart[item.id] || 0}</span>
                  <button className="qty-btn" onClick={() => changeQty(item.id, 1)}>+</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
      <div style={{ height: 80 }} />
      <div className={`cart-strip ${cartCount === 0 ? 'hidden' : ''}`} onClick={() => setView('order')}>
        <span className="cart-strip-count">{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
        <span className="cart-strip-cta">₹{cartTotal} · Proceed →</span>
      </div>
    </div>
  )

  return (
    <div className="fade-up">
      <div className="search-wrap">
        <div className="search-box">
          <span>🔍</span>
          <input type="text" placeholder="Search restaurants or dishes..." />
        </div>
      </div>
      <div className="pills-wrap">
        {[['all','All'],['restaurant','Restaurants'],['home','Home cooks'],['veg','Pure veg'],['tiffin','Tiffin']].map(([val, label]) => (
          <span key={val} className={`pill ${filter === val ? 'active' : ''}`} onClick={() => setFilter(val)}>{label}</span>
        ))}
      </div>
      <div className="section-label">Near you in Ladnun</div>
      <div className="rest-grid">
        {filtered.map(r => (
          <div className="rest-card" key={r.id} onClick={() => openRest(r)}>
            <div className="rest-thumb">{r.emoji}</div>
            <div className="rest-info">
              <div className="rest-name">{r.name}</div>
              <div className="rest-meta">
                ⭐ {r.rating}
                <span className="dot" />
                {r.time}
                <span className="dot" />
                <span className={r.type === 'home' ? 'badge-amber' : 'badge-green'}>
                  {r.type === 'home' ? 'Home cook' : 'Open'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
