import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { SONGS_BY_STRESS, BRAIN_STATE_EXPLANATIONS } from '@/lib/constants'
import type { StressLevel } from '@/lib/constants'
import { getStressColor, getStressLabel } from '@/lib/stress'
import MusicPlayer from '@/components/MusicPlayer'
import './TestResult.css'

type LocationState = {
  readings: { stressIndex?: number; timestamp: number }[]
  stressLevel: StressLevel
  testName?: string
}

const STRESS_ICON: Record<StressLevel, string> = {
  calm: '🌿',
  moderate: '⚖️',
  stress: '⚠️',
}

export default function TestResult() {
  const { testId: _testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const readings = state?.readings ?? []
  const stressLevel = (state?.stressLevel ?? 'moderate') as StressLevel
  const testName = state?.testName ?? 'Test'

  const suggestedSongs = SONGS_BY_STRESS[stressLevel]
  const explanation = BRAIN_STATE_EXPLANATIONS[stressLevel]
  const color = getStressColor(stressLevel)
  const label = getStressLabel(stressLevel)

  const points = readings.map((r, i) => ({
    x: readings.length > 1 ? (i / (readings.length - 1)) * 100 : 50,
    y: Math.min(1, Math.max(0, r.stressIndex ?? 0)) * 100,
  }))
  const pathD = points.length > 0
    ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${(100 - p.y).toFixed(1)}`).join(' ')
    : ''

  const stressValues = readings.map((r) => r.stressIndex ?? 0)
  const avg = stressValues.length > 0 ? stressValues.reduce((a, b) => a + b, 0) / stressValues.length : 0
  const max = stressValues.length > 0 ? Math.max(...stressValues) : 0
  const min = stressValues.length > 0 ? Math.min(...stressValues) : 0

  return (
    <div className="result-page">
      <div className="result-header fade-in-up">
        <p className="result-eyebrow">Session complete</p>
        <h1>Results <span className="result-sep">·</span> <span className="gradient-text">{testName}</span></h1>
        <p className="result-subtitle">Here is your brain activity summary for this session.</p>
      </div>

      <section className="result-section result-hero" style={{ '--hero-color': color } as React.CSSProperties}>
        <div className="result-hero-left">
          <h2>Brain state</h2>
          <div className="result-badge" style={{ borderColor: color, color }}>
            <span className="result-badge-icon">{STRESS_ICON[stressLevel]}</span>
            {label}
          </div>
          <p className="result-explanation">{explanation}</p>
        </div>
        <div className="result-hero-right">
          <div className="result-summary-grid">
            <div className="result-stat">
              <span className="result-stat-label">Readings</span>
              <span className="result-stat-num">{readings.length}</span>
            </div>
            <div className="result-stat">
              <span className="result-stat-label">Avg stress</span>
              <span className="result-stat-num">{avg.toFixed(2)}</span>
            </div>
            <div className="result-stat">
              <span className="result-stat-label">Peak</span>
              <span className="result-stat-num">{max.toFixed(2)}</span>
            </div>
            <div className="result-stat">
              <span className="result-stat-label">Low</span>
              <span className="result-stat-num">{min.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="result-section">
        <h2>Brain activity during test</h2>
        <div className="result-chart">
          {readings.length > 1 ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="result-chart-svg">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <g className="result-chart-grid">
                <line x1="0" y1="25" x2="100" y2="25" stroke="rgba(255,255,255,0.04)" strokeDasharray="0.5,1" vectorEffect="non-scaling-stroke" />
                <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.04)" strokeDasharray="0.5,1" vectorEffect="non-scaling-stroke" />
                <line x1="0" y1="75" x2="100" y2="75" stroke="rgba(255,255,255,0.04)" strokeDasharray="0.5,1" vectorEffect="non-scaling-stroke" />
              </g>
              <path d={`${pathD} L 100 100 L 0 100 Z`} fill="url(#chartGrad)" className="result-chart-area" />
              <path d={pathD} fill="none" stroke="url(#chartLine)" strokeWidth="2.5"
                strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                className="result-chart-line" />
              {points.map((p, i) => (
                <circle key={i} cx={p.x} cy={100 - p.y} r="1" fill="var(--accent-light)"
                  vectorEffect="non-scaling-stroke" className="result-chart-dot" />
              ))}
            </svg>
          ) : (
            <div className="result-chart-empty">
              <p className="muted">No data points — run the test with your device connected.</p>
            </div>
          )}
        </div>
        <div className="result-chart-axis">
          <span>lower = calmer</span>
          <span>Stress index over time</span>
          <span>higher = stressed</span>
        </div>
      </section>

      <section className="result-section">
        <h2>Suggested music</h2>
        <p className="muted" style={{ marginBottom: '0.85rem' }}>
          Based on your <strong style={{ color }}>{label.toLowerCase()}</strong> state, we suggest:
        </p>
        <MusicPlayer suggestedSongs={suggestedSongs} />
      </section>

      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Back to home
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/history')}>
          View history
        </button>
      </div>
    </div>
  )
}
