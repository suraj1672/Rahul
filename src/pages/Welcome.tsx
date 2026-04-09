import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { REASONS } from '@/lib/constants'
import './Welcome.css'

const HERO_POINTS = [
  { icon: '⚡', text: 'Real-time EEG via ESP32 + NodeMCU' },
  { icon: '🧠', text: 'Alpha / beta band-power stress detection' },
  { icon: '🎵', text: 'Automatic calming music on high stress' },
  { icon: '📊', text: 'Live dashboard with per-device data' },
]

export default function Welcome() {
  const [name, setName]     = useState('')
  const [email, setEmail]   = useState('')
  const [age, setAge]       = useState('')
  const [reason, setReason] = useState('')
  const { setUserInfo } = useUser()
  const navigate = useNavigate()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !reason) return
    setUserInfo({ name: name.trim(), email: email.trim(), age: age.trim(), reason })
    navigate('/connect')
  }

  return (
    <div className="welcome-page">
      {/* ── Left hero ─────────────────────────────── */}
      <div className="welcome-hero">
        <p className="welcome-hero-brand">NeuroCalm</p>
        <p className="welcome-hero-sub">EEG-based stress detection &amp; calming music feedback</p>
        <ul className="welcome-hero-bullets">
          {HERO_POINTS.map((p) => (
            <li key={p.text}>
              <span className="bullet-icon">{p.icon}</span>
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Right form ────────────────────────────── */}
      <div className="welcome-form-panel">
        <div className="welcome-card">
          <h2>Get started</h2>
          <p className="welcome-intro">Tell us a little about you to personalise your tests.</p>

          <form onSubmit={handleSubmit} className="welcome-form">
            <label>
              Name <span className="required">*</span>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul" required autoFocus />
            </label>
            <label>
              Email address
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul@example.com" />
            </label>
            <label>
              Age
              <input type="text" value={age} onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 17" inputMode="numeric" />
            </label>
            <label>
              Why have you come to the site? <span className="required">*</span>
              <select value={reason} onChange={(e) => setReason(e.target.value)} required>
                <option value="">Select a reason…</option>
                {REASONS.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-primary btn-block">
              Continue →
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
