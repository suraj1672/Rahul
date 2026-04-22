import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

  const totalFields = 2
  const filled = [name.trim() !== '', reason !== ''].filter(Boolean).length
  const progress = Math.round((filled / totalFields) * 100)
  const canSubmit = name.trim() !== '' && reason !== ''

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    setUserInfo({ name: name.trim(), email: email.trim(), age: age.trim(), reason })
    navigate('/connect')
  }

  return (
    <div className="welcome-page">
      {/* ── Left hero ─────────────────────────────── */}
      <div className="welcome-hero">
        <div className="welcome-hero-bg" aria-hidden="true">
          <div className="welcome-orb welcome-orb-1" />
          <div className="welcome-orb welcome-orb-2" />
        </div>

        <Link to="/" className="welcome-back">← Back to home</Link>

        <div className="welcome-hero-inner fade-in-up">
          <p className="welcome-hero-brand">
            <span className="welcome-brand-mark">⬡</span>
            NeuroCalm
          </p>
          <h1 className="welcome-hero-title">
            Let's get you <span className="gradient-text">set up</span>.
          </h1>
          <p className="welcome-hero-sub">Two minutes, two fields — then we'll take you to your first test.</p>
          <ul className="welcome-hero-bullets stagger">
            {HERO_POINTS.map((p) => (
              <li key={p.text}>
                <span className="bullet-icon">{p.icon}</span>
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── Right form ────────────────────────────── */}
      <div className="welcome-form-panel">
        <div className="welcome-card fade-in-up">
          <div className="welcome-card-top">
            <p className="welcome-step-label">Step 1 of 3 · Your profile</p>
            <h2>Get started</h2>
            <p className="welcome-intro">Tell us a little about you to personalise your tests.</p>
          </div>

          <div className="welcome-progress">
            <div className="welcome-progress-track">
              <div className="welcome-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span className="welcome-progress-label">{progress}% ready</span>
          </div>

          <form onSubmit={handleSubmit} className="welcome-form stagger">
            <label className="welcome-label">
              <span className="welcome-label-head">
                Name <span className="required">*</span>
              </span>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul" required autoFocus />
            </label>
            <label className="welcome-label">
              <span className="welcome-label-head">Email address <span className="welcome-optional">(optional)</span></span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. rahul@example.com" />
            </label>
            <label className="welcome-label">
              <span className="welcome-label-head">Age <span className="welcome-optional">(optional)</span></span>
              <input type="text" value={age} onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 17" inputMode="numeric" />
            </label>
            <label className="welcome-label">
              <span className="welcome-label-head">Why have you come to the site? <span className="required">*</span></span>
              <select value={reason} onChange={(e) => setReason(e.target.value)} required>
                <option value="">Select a reason…</option>
                {REASONS.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-primary btn-block" disabled={!canSubmit}>
              Continue
              <span className="welcome-cta-arrow">→</span>
            </button>
            <p className="welcome-privacy">Your data stays on-device unless you save a session.</p>
          </form>
        </div>
      </div>
    </div>
  )
}
