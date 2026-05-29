import React, { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import CustomerTab from './pages/CustomerTab'
import PartnerTab from './pages/PartnerTab'

export default function App() {
  const [tab, setTab] = useState('customer')

  return (
    <div className="zolo-app">
      <Toaster position="top-center" toastOptions={{ style: { fontFamily: 'DM Sans, sans-serif', fontSize: '14px' } }} />
      <div className="topbar">
        <span className="logo">ZO<span>LO</span></span>
        <span style={{ fontSize: 12, color: 'var(--zolo-gray-text)' }}>📍 Ladnun, Rajasthan</span>
      </div>
      <div className="tab-bar">
        <button className={`tab-btn ${tab === 'customer' ? 'active' : ''}`} onClick={() => setTab('customer')}>
          🛍 Order Food
        </button>
        <button className={`tab-btn ${tab === 'partner' ? 'active' : ''}`} onClick={() => setTab('partner')}>
          🏪 Partner
        </button>
      </div>
      <div className="page">
        {tab === 'customer' ? <CustomerTab /> : <PartnerTab />}
      </div>
    </div>
  )
}
