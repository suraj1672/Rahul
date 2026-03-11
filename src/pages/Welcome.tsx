import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { REASONS } from '@/lib/constants'
import './Welcome.css'

export default function Welcome() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')
  const [reason, setReason] = useState('')
  const { setUserInfo } = useUser()
  const navigate = useNavigate()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !reason) return
    setUserInfo({
      name: name.trim(),
      email: email.trim(),
      age: age.trim(),
      reason,
    })
    navigate('/connect')
  }

  return (
    <div className="welcome-page">
      <div className="welcome-card">
        <h1>NeuroCalm</h1>
        <p className="welcome-tagline">EEG stress detection & calming music</p>
        <p className="welcome-intro">Create an account to get started.</p>
        <form onSubmit={handleSubmit} className="welcome-form">
          <label>
            Name <span className="required">*</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul"
              required
              autoFocus
            />
          </label>
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. rahul@example.com"
            />
          </label>
          <label>
            Age
            <input
              type="text"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="e.g. 17"
              inputMode="numeric"
            />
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
            Continue
          </button>
        </form>
      </div>
    </div>
  )
}
