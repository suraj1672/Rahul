import { useState } from 'react'
import { useUser } from '@/contexts/UserContext'
import { REASONS } from '@/lib/constants'
import './Profile.css'

export default function Profile() {
  const { user, updateProfile, baseline, onboarding, selectedDeviceId } = useUser()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [age, setAge] = useState(user?.age ?? '')
  const [reason, setReason] = useState(user?.reason ?? '')
  const [saved, setSaved] = useState(false)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !reason) return
    updateProfile({ name, email, age, reason })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="profile-page">
      <h1>User Profile</h1>
      <p className="profile-intro">Update your account details used to personalise assessments.</p>

      <form className="profile-form card" onSubmit={handleSave}>
        <label>
          Name <span className="required">*</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Age <span className="optional">(optional)</span>
          <input type="text" value={age} onChange={(e) => setAge(e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Reason for coming to the website <span className="required">*</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)} required>
            <option value="">Select a reason…</option>
            {REASONS.map((r) => (
              <option key={r.id} value={r.id}>{r.label}</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-primary">Save profile</button>
        {saved && <span className="profile-saved">Saved</span>}
      </form>

      <section className="profile-meta card">
        <h2>Account status</h2>
        <ul>
          <li>Device connected: {onboarding.deviceConnected ? 'Yes' : 'No'}</li>
          <li>Selected device ID: {selectedDeviceId || '—'}</li>
          <li>Baseline done: {onboarding.baselineDone ? 'Yes' : 'No'}</li>
          {baseline && (
            <>
              <li>Baseline alpha: {baseline.alpha.toFixed(3)}</li>
              <li>Baseline beta: {baseline.beta.toFixed(3)}</li>
              <li>Baseline theta: {baseline.theta.toFixed(3)}</li>
              <li>Baseline β/α: {baseline.betaAlphaRatio.toFixed(3)}</li>
              <li>Baseline stress score: {baseline.stressScore}</li>
            </>
          )}
        </ul>
      </section>
    </div>
  )
}
