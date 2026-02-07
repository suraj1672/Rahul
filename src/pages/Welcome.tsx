import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import './Welcome.css'

export default function Welcome() {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [goal, setGoal] = useState('')
  const { setUserInfo } = useUser()
  const navigate = useNavigate()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setUserInfo({ name: name.trim(), age: age.trim(), goal: goal.trim() || undefined })
    navigate('/dashboard')
  }

  return (
    <div className="welcome-page">
      <div className="welcome-card">
        <h1>NeuroCalm</h1>
        <p className="welcome-tagline">EEG stress detection & calming music</p>
        <p className="welcome-intro">Tell us a bit about you to get started.</p>
        <form onSubmit={handleSubmit} className="welcome-form">
          <label>
            Your name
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
            What brings you here?
            <select value={goal} onChange={(e) => setGoal(e.target.value)}>
              <option value="">Select…</option>
              <option value="try">Just trying the app</option>
              <option value="stress">Manage stress</option>
              <option value="focus">Improve focus</option>
              <option value="other">Other</option>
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
