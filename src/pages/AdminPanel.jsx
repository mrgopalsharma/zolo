import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

const ADMIN_PIN = '2580'

export default function AdminPanel() {
  const [unlocked, setUnlocked] = useState(false)
  const [pin, setPin] = useState('')
  const [view, setView] = useState('list')
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(false)
  const [editingRest, setEditingRest] = useState(null)

  const [form, setForm] = useState({
    name: '', emoji: '🍛', type: 'restaurant', rating: '4.0',
    delivery_time: '30 min', veg: true, active: true,
    address: '', phone: ''
  })
  const [menuSections, setMenuSections] = useState([
    { cat: '', items: [{ name: '', desc: '', price: '' }] }
  ])

  useEffect(() => { if (unlocked) fetchRestaurants() }, [unlocked])

  async function fetchRestaurants() {
    setLoading(true)
    const { data, error } = await supabase.from('restaurants').select('*').order('created_at', { ascending: false })
    if (!error) setRestaurants(data || [])
    setLoading(false)
  }

  async function toggleActive(rest) {
    const { error } = await supabase.from('restaurants').update({ active: !rest.active }).eq('id', rest.id)
    if (error) toast.error('Failed to update')
    else { toast.success(rest.active ? 'Restaurant delisted' : 'Restaurant listed!'); fetchRestaurants() }
  }

  async function deleteRestaurant(id) {
    if (!window.confirm('Delete this restaurant permanently?')) return
    const { error } = await supabase.from('restaurants').delete().eq('id', id)
    if (error) toast.error('Failed to delete')
    else { toast.success('Deleted'); fetchRestaurants() }
  }

  async function saveRestaurant() {
    if (!form.name.trim()) { toast.error('Restaurant name is required'); return }
    const validSections = menuSections
      .filter(s => s.cat.trim())
      .map(s => ({ cat: s.cat, items: s.items.filter(i => i.name && i.price) }))
      .filter(s => s.items.length > 0)
    if (validSections.length === 0) { toast.error('Add at least one menu item'); return }

    const payload = { ...form, menu: JSON.stringify(validSections), rating: parseFloat(form.rating) || 4.0 }
    let error
    if (editingRest) {
      ({ error } = await supabase.from('restaurants').update(payload).eq('id', editingRest.id))
    } else {
      ({ error } = await supabase.from('restaurants').insert(payload))
    }
    if (error) { toast.error('Save failed: ' + error.message); return }
    toast.success(editingRest ? 'Restaurant updated!' : 'Restaurant added!')
    resetForm()
    fetchRestaurants()
    setView('list')
  }

  function resetForm() {
    setForm({ name: '', emoji: '🍛', type: 'restaurant', rating: '4.0', delivery_time: '30 min', veg: true, active: true, address: '', phone: '' })
    setMenuSections([{ cat: '', items: [{ name: '', desc: '', price: '' }] }])
    setEditingRest(null)
  }

  function startEdit(rest) {
    setEditingRest(rest)
    setForm({
      name: rest.name, emoji: rest.emoji, type: rest.type,
      rating: String(rest.rating), delivery_time: rest.delivery_time,
      veg: rest.veg, active: rest.active, address: rest.address || '', phone: rest.phone || ''
    })
    try {
      const parsed = JSON.parse(rest.menu)
      setMenuSections(parsed.map(s => ({
        cat: s.cat,
        items: s.items.map(i => ({ name: i.name, desc: i.desc || '', price: String(i.price) }))
      })))
    } catch { setMenuSections([{ cat: '', items: [{ name: '', desc: '', price: '' }] }]) }
    setView('add')
  }

  function addSection() {
    setMenuSections(prev => [...prev, { cat: '', items: [{ name: '', desc: '', price: '' }] }])
  }

  function removeSection(si) {
    setMenuSections(prev => prev.filter((_, i) => i !== si))
  }

  function updateSection(si, val) {
    setMenuSections(prev => prev.map((s, i) => i === si ? { ...s, cat: val } : s))
  }

  function addItem(si) {
    setMenuSections(prev => prev.map((s, i) => i === si ? { ...s, items: [...s.items, { name: '', desc: '', price: '' }] } : s))
  }

  function removeItem(si, ii) {
    setMenuSections(prev => prev.map((s, i) => i === si ? { ...s, items: s.items.filter((_, j) => j !== ii) } : s))
  }

  function updateItem(si, ii, field, val) {
    setMenuSections(prev => prev.map((s, i) => i === si ? {
      ...s, items: s.items.map((item, j) => j === ii ? { ...item, [field]: val } : item)
    } : s))
  }

  function handlePinKey(digit) {
    const next = pin + digit
    setPin(next)
    if (next.length === 4) {
      if (next === ADMIN_PIN) { setUnlocked(true); setPin('') }
      else { toast.error('Wrong PIN'); setPin('') }
    }
  }

  const EMOJIS = ['🍛','🍜','🥘','🫕','🍱','🍲','🧆','🥗','🍕','🍔','🥙','🫔','🍣','🍩','🧁','🎂','☕','🥤']

  if (!unlocked) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, padding: 32 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Admin Panel</div>
      <div style={{ fontSize: 13, color: 'var(--zolo-gray-text)', marginBottom: 28 }}>Enter your PIN to continue</div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{ width: 14, height: 14, borderRadius: '50%', background: i < pin.length ? 'var(--zolo-black)' : 'var(--zolo-gray-mid)' }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, width: 200 }}>
        {[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map((d, idx) => (
          <button key={idx} onClick={() => d === '⌫' ? setPin(p => p.slice(0,-1)) : d !== '' ? handlePinKey(String(d)) : null}
            style={{ height: 52, borderRadius: 'var(--radius-md)', border: '1px solid var(--zolo-gray-mid)', background: d === '' ? 'transparent' : 'var(--zolo-white)', fontSize: d === '⌫' ? 18 : 20, fontWeight: 500, cursor: d === '' ? 'default' : 'pointer', color: 'var(--zolo-black)' }}>
            {d}
          </button>
        ))}
      </div>
    </div>
  )

  if (view === 'add') return (
    <div style={{ padding: '0 0 40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--zolo-gray-mid)' }}>
        <button onClick={() => { resetForm(); setView('list') }} style={{ background: 'none', border: 'none', fontSize: 13, color: 'var(--zolo-gray-text)', cursor: 'pointer' }}>← Back</button>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{editingRest ? 'Edit Restaurant' : 'Add Restaurant'}</div>
        <button onClick={saveRestaurant} style={{ background: 'var(--zolo-green)', color: '#fff', border: 'none', borderRadius: 20, padding: '7px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Save</button>
      </div>

      <div style={{ padding: '16px 20px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--zolo-gray-text)' }}>Basic Info</div>

        <label className="form-label">Restaurant name *</label>
        <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Sharma Dhaba" />

        <label className="form-label">Emoji icon</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {EMOJIS.map(e => (
            <button key={e} onClick={() => setForm(f => ({ ...f, emoji: e }))}
              style={{ width: 36, height: 36, borderRadius: 8, border: form.emoji === e ? '2px solid var(--zolo-green)' : '1px solid var(--zolo-gray-mid)', background: form.emoji === e ? 'var(--zolo-green-light)' : 'var(--zolo-white)', fontSize: 18, cursor: 'pointer' }}>
              {e}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label className="form-label">Type</label>
            <select className="form-input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="restaurant">Restaurant</option>
              <option value="home">Home cook</option>
            </select>
          </div>
          <div>
            <label className="form-label">Rating</label>
            <input className="form-input" type="number" min="1" max="5" step="0.1" value={form.rating} onChange={e => setForm(f => ({ ...f, rating: e.target.value }))} placeholder="4.2" />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label className="form-label">Delivery time</label>
            <input className="form-input" value={form.delivery_time} onChange={e => setForm(f => ({ ...f, delivery_time: e.target.value }))} placeholder="30 min" />
          </div>
          <div>
            <label className="form-label">Phone</label>
            <input className="form-input" type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="+91 98765 43210" />
          </div>
        </div>

        <label className="form-label">Address</label>
        <input className="form-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Shop no, area, Ladnun" />

        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.veg} onChange={e => setForm(f => ({ ...f, veg: e.target.checked }))} />
            Pure veg only
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <input type="checkbox" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} />
            Listed (visible to customers)
          </label>
        </div>

        <div style={{ height: 1, background: 'var(--zolo-gray-mid)', margin: '8px 0 16px' }} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--zolo-gray-text)' }}>Menu</div>

        {menuSections.map((section, si) => (
          <div key={si} style={{ background: 'var(--zolo-gray)', borderRadius: 12, padding: 14, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <input className="form-input" style={{ margin: 0, flex: 1 }} value={section.cat} onChange={e => updateSection(si, e.target.value)} placeholder="Section name (e.g. Thali, Snacks)" />
              {menuSections.length > 1 && (
                <button onClick={() => removeSection(si)} style={{ background: 'none', border: 'none', color: '#FF4444', fontSize: 18, cursor: 'pointer', flexShrink: 0 }}>×</button>
              )}
            </div>
            {section.items.map((item, ii) => (
              <div key={ii} style={{ background: 'var(--zolo-white)', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, marginBottom: 6 }}>
                  <input className="form-input" style={{ margin: 0 }} value={item.name} onChange={e => updateItem(si, ii, 'name', e.target.value)} placeholder="Item name *" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 13, color: 'var(--zolo-gray-text)' }}>₹</span>
                    <input className="form-input" style={{ margin: 0, width: 70 }} type="number" value={item.price} onChange={e => updateItem(si, ii, 'price', e.target.value)} placeholder="0" />
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input className="form-input" style={{ margin: 0, flex: 1 }} value={item.desc} onChange={e => updateItem(si, ii, 'desc', e.target.value)} placeholder="Short description (optional)" />
                  {section.items.length > 1 && (
                    <button onClick={() => removeItem(si, ii)} style={{ background: 'none', border: 'none', color: '#FF4444', fontSize: 16, cursor: 'pointer', flexShrink: 0 }}>×</button>
                  )}
                </div>
              </div>
            ))}
            <button onClick={() => addItem(si)} style={{ width: '100%', padding: '8px', borderRadius: 8, border: '1px dashed var(--zolo-gray-mid)', background: 'transparent', fontSize: 13, color: 'var(--zolo-green-dark)', cursor: 'pointer', fontWeight: 500 }}>
              + Add item
            </button>
          </div>
        ))}

        <button onClick={addSection} style={{ width: '100%', padding: '10px', borderRadius: 10, border: '1px dashed var(--zolo-gray-mid)', background: 'transparent', fontSize: 13, color: 'var(--zolo-gray-text)', cursor: 'pointer', marginBottom: 20 }}>
          + Add menu section
        </button>

        <button className="place-btn" onClick={saveRestaurant}>
          {editingRest ? 'Update Restaurant' : 'Add Restaurant to Zolo'}
        </button>
      </div>
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: '1px solid var(--zolo-gray-mid)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800 }}>
          Restaurants <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--zolo-gray-text)' }}>({restaurants.length})</span>
        </div>
        <button onClick={() => { resetForm(); setView('add') }}
          style={{ background: 'var(--zolo-green)', color: '#fff', border: 'none', borderRadius: 20, padding: '8px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          + Add new
        </button>
      </div>

      <div style={{ padding: '12px 20px' }}>
        {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--zolo-gray-text)', fontSize: 14 }}>Loading...</div>}
        {!loading && restaurants.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🍽</div>
            <div style={{ fontSize: 14, color: 'var(--zolo-gray-text)', marginBottom: 16 }}>No restaurants yet. Add your first one!</div>
            <button className="place-btn" style={{ maxWidth: 200 }} onClick={() => setView('add')}>Add restaurant</button>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {restaurants.map(rest => (
            <div key={rest.id} style={{ background: 'var(--zolo-white)', border: `1px solid ${rest.active ? 'var(--zolo-gray-mid)' : '#FFD0D0'}`, borderRadius: 14, padding: 14 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ fontSize: 32, flexShrink: 0 }}>{rest.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700 }}>{rest.name}</span>
                    <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: rest.active ? '#E1F5EE' : '#FFE4E4', color: rest.active ? '#085041' : '#991B1B' }}>
                      {rest.active ? 'Listed' : 'Delisted'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--zolo-gray-text)' }}>
                    ⭐ {rest.rating} · {rest.delivery_time} · {rest.type === 'home' ? 'Home cook' : 'Restaurant'} · {rest.veg ? '🟢 Veg' : 'Veg & non-veg'}
                  </div>
                  {rest.address && <div style={{ fontSize: 12, color: 'var(--zolo-gray-text)', marginTop: 2 }}>📍 {rest.address}</div>}
                  {rest.phone && <div style={{ fontSize: 12, color: 'var(--zolo-gray-text)' }}>📞 {rest.phone}</div>}
                  <div style={{ fontSize: 12, color: 'var(--zolo-gray-text)', marginTop: 4 }}>
                    {(() => { try { const m = JSON.parse(rest.menu); return `${m.length} sections · ${m.reduce((a,s)=>a+s.items.length,0)} items` } catch { return '' } })()}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button onClick={() => startEdit(rest)}
                  style={{ flex: 1, padding: '8px', borderRadius: 8, border: '1px solid var(--zolo-gray-mid)', background: 'transparent', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: 'var(--zolo-black)' }}>
                  ✏️ Edit
                </button>
                <button onClick={() => toggleActive(rest)}
                  style={{ flex: 1, padding: '8px', borderRadius: 8, border: `1px solid ${rest.active ? '#FFD0D0' : 'var(--zolo-green)'}`, background: 'transparent', fontSize: 12, fontWeight: 600, cursor: 'pointer', color: rest.active ? '#991B1B' : 'var(--zolo-green-dark)' }}>
                  {rest.active ? '🔴 Delist' : '🟢 List'}
                </button>
                <button onClick={() => deleteRestaurant(rest.id)}
                  style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #FFD0D0', background: 'transparent', fontSize: 12, cursor: 'pointer', color: '#991B1B' }}>
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
