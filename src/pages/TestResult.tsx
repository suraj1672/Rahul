import { useState } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { SONGS_BY_STRESS, BRAIN_STATE_EXPLANATIONS, BRAIN_STATE_LABELS } from '@/lib/constants'
import type { StressLevel, BrainState } from '@/lib/constants'
import { getStressColor, getStressLabel } from '@/lib/stress'
import MusicPlayer from '@/components/MusicPlayer'
import './TestResult.css'

type LocationState = {
  readings: {
    stressIndex?: number
    timestamp: number
    alpha?: number
    beta?: number
    theta?: number
    delta?: number
    gamma?: number
  }[]
  stressLevel: StressLevel
  testName?: string
  stressScore?: number
  brainState?: BrainState
  baselineScore?: number
  confidence?: number
  recommendedMusic?: string[]
}

export default function TestResult() {
  const { testId: _testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const readings = state?.readings ?? []
  const stressLevel = (state?.stressLevel ?? 'moderate') as StressLevel
  const testName = state?.testName ?? 'Test'
  const stressScore = state?.stressScore
  const brainState = state?.brainState
  const baselineScore = state?.baselineScore
  const confidence = state?.confidence
  const [feedback, setFeedback] = useState('')

  const suggestedSongs = SONGS_BY_STRESS[stressLevel]
  const explanation = BRAIN_STATE_EXPLANATIONS[stressLevel]
  const color = getStressColor(stressLevel)
  const label = getStressLabel(stressLevel)
  const change =
    stressScore != null && baselineScore != null ? stressScore - baselineScore : null

  const points = readings.map((r, i) => ({
    x: readings.length > 1 ? (i / (readings.length - 1)) * 100 : 50,
    y: Math.min(1, Math.max(0, r.stressIndex ?? 0)) * 100,
  }))
  const pathD = points.length > 0
    ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${(100 - p.y).toFixed(1)}`).join(' ')
    : ''

  const avgBands = (() => {
    if (!readings.length) return null
    const n = readings.length
    return {
      delta: readings.reduce((s, r) => s + (r.delta ?? 0), 0) / n,
      theta: readings.reduce((s, r) => s + (r.theta ?? 0), 0) / n,
      alpha: readings.reduce((s, r) => s + (r.alpha ?? 0), 0) / n,
      beta: readings.reduce((s, r) => s + (r.beta ?? 0), 0) / n,
      gamma: readings.reduce((s, r) => s + (r.gamma ?? 0), 0) / n,
    }
  })()

  return (
    <div className="result-page">
      <h1>Results: {testName}</h1>
      <p className="result-subtitle">Stress analysis from this session — also shown on your dashboard under recent tests.</p>

      <section className="result-section">
        <h2>Stress Analysis</h2>
        <div className="result-stress-grid">
          <div>
            <span>Current Stress Score</span>
            <strong>{stressScore ?? '–'}</strong>
          </div>
          <div>
            <span>Baseline Stress Score</span>
            <strong>{baselineScore ?? '–'}</strong>
          </div>
          <div>
            <span>Change from baseline</span>
            <strong>
              {change != null ? `${change > 0 ? '+' : ''}${change}` : '–'}
            </strong>
          </div>
          <div>
            <span>Confidence</span>
            <strong>{confidence != null ? `${confidence}%` : '–'}</strong>
          </div>
        </div>
        <div className="result-badge" style={{ borderColor: color, color, marginTop: '1rem' }}>
          {label}
        </div>
        {brainState && (
          <p className="result-explanation" style={{ marginTop: '0.75rem' }}>
            Dominant brain state: <strong>{BRAIN_STATE_LABELS[brainState]}</strong>
          </p>
        )}
        <p className="result-explanation" style={{ marginTop: '0.6rem' }}>{explanation}</p>
      </section>

      {avgBands && (
        <section className="result-section">
          <h2>EEG bands (session average)</h2>
          <div className="result-stress-grid">
            {(['delta', 'theta', 'alpha', 'beta', 'gamma'] as const).map((k) => (
              <div key={k}>
                <span>{k}</span>
                <strong>{avgBands[k].toFixed(3)}</strong>
              </div>
            ))}
          </div>
          <p style={{ marginTop: '0.75rem' }}>
            <Link to="/results">More about test results →</Link>
          </p>
        </section>
      )}

      <section className="result-section">
        <h2>Brain activity during test</h2>
        <div className="result-chart">
          {readings.length > 1 ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="result-chart-svg">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${pathD} L 100 100 L 0 100 Z`} fill="url(#chartGrad)" />
              <path d={pathD} fill="none" stroke="var(--accent-light)" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <p className="muted">No data points — run the test with your device connected.</p>
            </div>
          )}
        </div>
        <p className="result-chart-caption">Calm index over time (higher on chart = calmer)</p>
      </section>

      <section className="result-section">
        <h2>Recommended music</h2>
        <p className="muted" style={{ marginBottom: '0.75rem' }}>
          Based on your <strong style={{ color }}>{label.toLowerCase()}</strong> state:
        </p>
        <MusicPlayer suggestedSongs={suggestedSongs} />
      </section>

      <section className="result-section">
        <h2>Your feedback (optional)</h2>
        <textarea
          className="result-feedback"
          rows={3}
          placeholder="How did this session feel?"
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </section>

      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/history')}>
          View history
        </button>
      </div>
    </div>
  )
}
