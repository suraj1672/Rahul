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
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as LocationState | null
  const readings = state?.readings ?? []
  const stressLevel = (state?.stressLevel ?? 'moderate') as StressLevel
  const testName = state?.testName ?? 'Test'

  const suggestedSongs = SONGS_BY_STRESS[stressLevel]
  const explanation = BRAIN_STATE_EXPLANATIONS[stressLevel]

  // Simple line chart: x = time index, y = stress index (0-1 scale)
  const points = readings
    .map((r, i) => ({
      x: readings.length > 1 ? (i / (readings.length - 1)) * 100 : 0,
      y: Math.min(1, Math.max(0, r.stressIndex ?? 0)) * 100,
    }))
    .filter((p) => readings.length > 0)
  const pathD =
    points.length > 0
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${100 - p.y}`).join(' ')
      : ''

  return (
    <div className="result-page">
      <h1>Results: {testName}</h1>

      <section className="result-section result-graph">
        <h2>Brain activity during test</h2>
        <div className="result-chart">
          {readings.length > 0 ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="result-chart-svg">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${pathD} L 100 100 L 0 100 Z`} fill="url(#chartGrad)" />
              <path d={pathD} fill="none" stroke="var(--accent-light)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <p className="muted">No data points recorded. Run the test with your device connected.</p>
          )}
        </div>
        <p className="result-chart-caption">Stress index over time (lower = calmer)</p>
      </section>

      <section className="result-section">
        <h2>Brain state</h2>
        <div className="result-badge" style={{ borderColor: getStressColor(stressLevel) }}>
          {getStressLabel(stressLevel)}
        </div>
      </section>

      <section className="result-section">
        <h2>Suggested song</h2>
        <p className="muted">Based on your current state, we recommend:</p>
        <MusicPlayer suggestedSongs={suggestedSongs} />
      </section>

      <section className="result-section">
        <h2>What this means</h2>
        <p className="result-explanation">{explanation}</p>
      </section>

      <div className="result-actions">
        <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
          Back to home
        </button>
      </div>
    </div>
  )
}
