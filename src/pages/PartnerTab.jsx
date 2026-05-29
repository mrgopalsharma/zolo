import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

export default function PartnerTab() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrders()
    const sub = supabase
      .channel('orders-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchOrders())
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  async function fetchOrders() {
    setLoading(true)
    const today = new Date().toISOString().split('T')[0]
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .gte('created_at', today)
      .order('created_at', { ascending: false })
    if (!error) setOrders(data || [])
    setLoading(false)
  }

  async function updateStatus(id, status) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id)
    if (error) toast.error('Update failed')
    else toast.success(status === 'preparing' ? 'Order accepted!' : status === 'delivered' ? 'Marked as delivered' : 'Order rejected')
    fetchOrders()
  }

  const todayOrders = orders.length
  const todayRevenue = orders.filter(o => o.status !== 'rejected').reduce((s, o) => s + (o.total || 0), 0)
  const pending = orders.filter(o => o.status === 'new').length

  function timeAgo(ts) {
    const diff = Math.floor((Date.now() - new Date(ts)) / 1000)
    if (diff < 60) return 'just now'
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
    return `${Math.floor(diff / 3600)}h ago`
  }

  function parseItems(raw) {
    try {
      return JSON.parse(raw).map(i => `${i.name} × ${i.qty}`).join(', ')
    } catch { return raw }
  }

  return (
    <div className="fade-up">
      <div style={{ padding: '14px 20px 8px' }}>
        <div style={{ fontSize: 13, color: 'var(--zolo-gray-text)', marginBottom: 12 }}>
          🏪 Sharma Dhaba — Today's overview
        </div>
        <div className="stat-grid" style={{ padding: 0 }}>
          <div className="stat-card">
            <div className="stat-label">Orders</div>
            <div className="stat-val">{todayOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Revenue</div>
            <div className="stat-val">₹{todayRevenue.toLocaleString('en-IN')}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-val" style={{ color: pending > 0 ? '#F59E0B' : 'var(--zolo-black)' }}>{pending}</div>
          </div>
        </div>
      </div>

      <div style={{ padding: '14px 20px 8px' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
          Live orders
        </div>
        {loading && <div className="empty-state">Loading orders...</div>}
        {!loading && orders.length === 0 && (
          <div className="empty-state">No orders today yet.<br />Share Zolo with customers to get started! 🚀</div>
        )}
        <div className="order-list">
          {orders.map(order => (
            <div className={`o-card ${order.status === 'new' ? 'new-order' : ''}`} key={order.id}>
              <div className="o-top">
                <div>
                  <div className="o-id">#{String(order.id).padStart(3, '0')}</div>
                  <div className="o-time">{timeAgo(order.created_at)}</div>
                </div>
                <span className={`o-status-pill status-${order.status}`}>
                  {order.status === 'new' ? '🔔 New order'
                    : order.status === 'preparing' ? '🍳 Preparing'
                    : order.status === 'delivered' ? '✅ Delivered'
                    : '❌ Rejected'}
                </span>
              </div>
              <div className="o-items">
                <strong style={{ color: 'var(--zolo-black)', fontSize: 13 }}>{order.customer_name}</strong>
                <span style={{ color: 'var(--zolo-gray-text)', fontSize: 12 }}> · {order.customer_phone}</span>
                <br />
                {parseItems(order.items)}
                <br />
                <span style={{ fontSize: 12 }}>📍 {order.customer_address}</span>
              </div>
              <div className="o-footer">
                <span className="o-amount">₹{order.total}</span>
                <div className="o-actions">
                  {order.status === 'new' && <>
                    <button className="o-btn accept" onClick={() => updateStatus(order.id, 'preparing')}>Accept</button>
                    <button className="o-btn reject" onClick={() => updateStatus(order.id, 'rejected')}>Reject</button>
                  </>}
                  {order.status === 'preparing' && (
                    <button className="o-btn ready" onClick={() => updateStatus(order.id, 'delivered')}>Mark delivered</button>
                  )}
                  {(order.status === 'delivered' || order.status === 'rejected') && (
                    <span style={{ fontSize: 12, color: 'var(--zolo-gray-text)' }}>Completed</span>
                  )}
                </div>
              </div>
              <div style={{ marginTop: 8, fontSize: 12, color: 'var(--zolo-gray-text)' }}>
                💳 {order.payment_method === 'upi' ? 'UPI payment' : 'Cash on delivery'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
