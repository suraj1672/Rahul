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

  return (
    <div className="result-page">
      <h1>Results: {testName}</h1>
      <p className="result-subtitle">Here is your brain activity summary for this session.</p>

      <section className="result-section">
        <h2>Brain state</h2>
        <div className="result-badge" style={{ borderColor: color, color }}>
          {label}
        </div>
        <p className="result-explanation" style={{ marginTop: '0.6rem' }}>{explanation}</p>
      </section>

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
        <p className="result-chart-caption">Stress index over time (lower = calmer)</p>
      </section>

      <section className="result-section">
        <h2>Suggested music</h2>
        <p className="muted" style={{ marginBottom: '0.75rem' }}>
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
