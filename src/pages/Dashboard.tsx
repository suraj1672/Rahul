import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { useUserSessions } from '@/hooks/useEegSessions'
import {
  GENERAL_TESTS,
  REASON_RECOMMENDED_TESTS,
  REASONS,
  DB_PATHS,
  BRAIN_STATE_LABELS,
  getTestById,
} from '@/lib/constants'
import type { ReasonId } from '@/lib/constants'
import {
  stressScoreFromIndex,
  stressScoreFromBands,
  getDominantBrainState,
  levelFromStressScore,
  getStressColor,
  getStressLabel,
  confidenceFromSampleCount,
} from '@/lib/stress'
import { extractFeatures } from '@/lib/eeg/features'
import { toEegSample } from '@/lib/eeg/model'
import { estimateMentalState } from '@/lib/mentalState/ruleBased'
import { STRESS_CATEGORY_LABELS } from '@/config/stressConfig'
import './Dashboard.css'

type TrendRange = 'last' | 'today' | 'week' | 'month'

function ScrollingWave({ history }: { history: { stressIndex?: number; alpha?: number }[] }) {
  const points = history.slice(-60).map((h, i, arr) => {
    const v = typeof h.stressIndex === 'number' ? h.stressIndex : (h.alpha ?? 0.5)
    const x = arr.length > 1 ? (i / (arr.length - 1)) * 100 : 50
    const y = 100 - Math.min(1, Math.max(0, v)) * 80 - 10
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const d = points.length > 1 ? `M ${points.join(' L ')}` : ''
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="eeg-wave-svg">
      <path d={d} fill="none" stroke="var(--accent-light)" strokeWidth="1.5"
        vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function BandBar({ label, value }: { label: string; value?: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, value ?? 0)) * 100)
  return (
    <div className="band-row">
      <span className="band-label">{label}</span>
      <div className="band-track"><div className="band-fill" style={{ width: `${pct}%` }} /></div>
      <span className="band-value">{value != null ? value.toFixed(3) : '–'}</span>
    </div>
  )
}

export default function Dashboard() {
  const { user, baseline, selectedDeviceId, setSelectedDeviceId } = useUser()
  const { devices, loading: devicesLoading } = useDevices()
  const { sessions } = useUserSessions(user?.localId ?? null)
  const [sensorDeviceId, setSensorDeviceId] = useState(selectedDeviceId)
  const [sensorManualId, setSensorManualId] = useState('')
  const [trendRange, setTrendRange] = useState<TrendRange>('today')
  const activeSensorId = sensorDeviceId || sensorManualId.trim() || null
  const { data: live, error, history, bands, hasSignal } = useEegLive(activeSensorId)

  useEffect(() => {
    if (!sensorDeviceId && !sensorManualId.trim() && (selectedDeviceId || devices[0]?.id))
      setSensorDeviceId(selectedDeviceId || devices[0]?.id || '')
  }, [devices, sensorDeviceId, sensorManualId, selectedDeviceId])

  useEffect(() => {
    if (activeSensorId) setSelectedDeviceId(activeSensorId)
  }, [activeSensorId, setSelectedDeviceId])

  const reason = (user?.reason ?? 'curious') as ReasonId
  const recommendedIds = REASON_RECOMMENDED_TESTS[reason] ?? ['resting', 'recovery']
  const recommended = recommendedIds.map((id) => getTestById(id)).filter(Boolean)
  const reasonLabel = REASONS.find((r) => r.id === reason)?.label ?? 'Your goals'

  const currentStress = useMemo(() => {
    if (typeof live?.stressIndex === 'number') return stressScoreFromIndex(live.stressIndex)
    if (bands.alpha != null || bands.beta != null)
      return stressScoreFromBands(bands.alpha ?? 0, bands.beta ?? 0)
    return null
  }, [live, bands])

  const brainState = getDominantBrainState(bands)
  const mental = useMemo(() => {
    const sample = toEegSample(live)
    if (!sample) return null
    return estimateMentalState(extractFeatures(sample, [], baseline), baseline, history.length)
  }, [live, baseline, history.length])
  const baselineScore = baseline?.stressScore ?? null
  const changeFromBaseline =
    currentStress != null && baselineScore != null ? currentStress - baselineScore : null
  const confidence = confidenceFromSampleCount(history.length, 20)
  const connected = hasSignal && !error

  const lastSession = sessions[0]
  const filteredSessions = useMemo(() => {
    const now = Date.now()
    const day = 86400000
    if (trendRange === 'last') return sessions.slice(0, 1)
    if (trendRange === 'today') {
      const start = new Date(); start.setHours(0, 0, 0, 0)
      return sessions.filter((s) => s.startTime >= start.getTime())
    }
    if (trendRange === 'week') return sessions.filter((s) => s.startTime >= now - 7 * day)
    return sessions.filter((s) => s.startTime >= now - 30 * day)
  }, [sessions, trendRange])

  const trendPoints = filteredSessions.slice(0, 12).reverse().map((s, i, arr) => {
    const score = s.stressScore ?? (s.avgStressIndex != null ? stressScoreFromIndex(s.avgStressIndex) : 50)
    const x = arr.length > 1 ? (i / (arr.length - 1)) * 100 : 50
    const y = 100 - Math.min(100, Math.max(0, score)) * 0.85 - 5
    return { x, y, score }
  })
  const trendPath = trendPoints.length > 1
    ? trendPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : ''

  const dominantHz = typeof live?.dominantHz === 'number' ? live.dominantHz : null

  const recentLevel = lastSession?.finalStressLevel as 'calm' | 'moderate' | 'stress' | undefined

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.name}</h1>
        <p className="dashboard-intro">
          Live dashboard · recommended for <strong>{reasonLabel}</strong>
        </p>
      </div>

      {/* Device status */}
      <div className="dash-grid-top">
        <section className="sensor-panel dash-status-card">
          <h2>Device Status</h2>
          <div className={`status-pill ${connected ? 'on' : 'off'}`}>
            {connected ? '● Connected' : '○ Disconnected'}
          </div>
          <div className="sensor-device-select">
            <label>Device ID</label>
            {devicesLoading ? (
              <p className="muted">Scanning Firebase…</p>
            ) : devices.length > 0 ? (
              <div className="device-pill-list">
                {devices.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`device-pill ${sensorDeviceId === d.id && !sensorManualId.trim() ? 'active' : ''}`}
                    onClick={() => { setSensorDeviceId(d.id); setSensorManualId('') }}
                  >
                    {d.id}
                  </button>
                ))}
              </div>
            ) : null}
            <input
              type="text"
              placeholder="Or type device ID"
              value={sensorManualId}
              onChange={(e) => { setSensorManualId(e.target.value); if (e.target.value.trim()) setSensorDeviceId('') }}
              className="sensor-manual-id"
            />
            {activeSensorId && (
              <p className="sensor-path">Firebase: <code>{DB_PATHS.eegLive(activeSensorId)}</code></p>
            )}
          </div>
          {error && <p className="sensor-error">⚠ {error}</p>}
          <div className="status-meta">
            <div>
              <span>Previous stress</span>
              <strong>
                {lastSession?.stressScore != null
                  ? lastSession.stressScore
                  : lastSession?.finalStressLevel
                    ? getStressLabel(recentLevel ?? 'moderate')
                    : '–'}
              </strong>
            </div>
            <div>
              <span>Baseline stress</span>
              <strong>{baselineScore ?? '–'}</strong>
            </div>
          </div>
        </section>

        <section className="sensor-panel">
          <div className="sensor-panel-top">
            <h2><span className="live-dot" /> Live EEG</h2>
            {dominantHz != null && <span className="muted">Dominant {dominantHz.toFixed(1)} Hz</span>}
          </div>
          <div className="eeg-wave-wrap">
            {history.length > 1 ? (
              <ScrollingWave history={history} />
            ) : (
              <p className="muted">Waiting for scrolling waveform…</p>
            )}
          </div>
          <p className="muted" style={{ marginTop: '0.5rem', fontSize: '0.8rem' }}>
            Feature stream · FFT window updates from device
          </p>
        </section>
      </div>

      {/* Brain waves + stress */}
      <div className="dash-grid-mid">
        <section className="sensor-panel">
          <h2>Brain Wave Activity</h2>
          <BandBar label="Delta" value={bands.delta} />
          <BandBar label="Theta" value={bands.theta} />
          <BandBar label="Alpha" value={bands.alpha ?? (typeof live?.alpha === 'number' ? live.alpha : undefined)} />
          <BandBar label="Beta" value={bands.beta ?? (typeof live?.beta === 'number' ? live.beta : undefined)} />
          <BandBar label="Gamma" value={bands.gamma} />
          <p className="muted" style={{ marginTop: '0.75rem' }}>
            Dominant frequency:{' '}
            <strong>{dominantHz != null ? `${dominantHz.toFixed(1)} Hz` : '–'}</strong>
            {' · '}
            <Link to="/results">Deeper analysis →</Link>
          </p>
        </section>

        <section className="sensor-panel stress-panel">
          <h2>Stress Analysis</h2>
          <div className="stress-score-big">
            {currentStress != null ? currentStress : '–'}
            <span>Current Stress Score</span>
          </div>
          <div className="stress-stats">
            <div>
              <span>Baseline</span>
              <strong>{baselineScore ?? '–'}</strong>
            </div>
            <div>
              <span>Change</span>
              <strong>
                {changeFromBaseline != null
                  ? `${changeFromBaseline > 0 ? '+' : ''}${changeFromBaseline}`
                  : '–'}
              </strong>
            </div>
            <div>
              <span>Confidence</span>
              <strong>{confidence}%</strong>
            </div>
          </div>
          <p className="brain-state-line">
            Dominant brain state:{' '}
            <strong>{BRAIN_STATE_LABELS[brainState]}</strong>
            {currentStress != null && (
              <>
                {' · '}
                <span style={{ color: getStressColor(levelFromStressScore(currentStress)) }}>
                  {getStressLabel(levelFromStressScore(currentStress))}
                </span>
              </>
            )}
            {mental && <> · {STRESS_CATEGORY_LABELS[mental.stressCategory]}</>}
          </p>
          {mental && (
            <div className="stress-stats" style={{ marginTop: '0.75rem' }}>
              <div><span>Relaxation</span><strong>{mental.relaxationScore}</strong></div>
              <div><span>Arousal</span><strong>{mental.arousal}</strong></div>
              <div><span>Cognitive load</span><strong>{mental.cognitiveLoad}</strong></div>
            </div>
          )}
        </section>
      </div>

      <section className="recent-test-strip adaptive-cta">
        <h2>Adaptive Calm Music</h2>
        <div className="recent-test-body">
          <div>
            <strong>Generate music from your live EEG</strong>
            <span className="muted">Uses your baseline, then adapts tempo and instruments as stress changes.</span>
          </div>
          <Link to="/adaptive-music" className="btn btn-primary">Open Adaptive Calm Music</Link>
        </div>
      </section>

      {/* Recent test result strip */}
      {lastSession && (
        <section className="recent-test-strip">
          <h2>Recent test</h2>
          <div className="recent-test-body">
            <div>
              <strong>{getTestById(lastSession.testType)?.name ?? lastSession.testType}</strong>
              <span className="muted">{new Date(lastSession.startTime).toLocaleString()}</span>
            </div>
            <div className="recent-test-score">
              Stress score:{' '}
              <strong>{lastSession.stressScore ?? '–'}</strong>
              {lastSession.brainState && (
                <span> · {lastSession.brainState.replace('_', ' ')}</span>
              )}
            </div>
            <Link to="/results">View analysis →</Link>
          </div>
        </section>
      )}

      {/* Trends */}
      <section className="sensor-panel trends-panel">
        <div className="sensor-panel-top">
          <h2>Trends</h2>
          <div className="trend-tabs">
            {([
              ['last', 'Last session'],
              ['today', 'Today'],
              ['week', 'This week'],
              ['month', 'This month'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`trend-tab ${trendRange === id ? 'active' : ''}`}
                onClick={() => setTrendRange(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="trend-chart">
          {trendPath ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="trend-svg">
              <path d={trendPath} fill="none" stroke="var(--teal-light)" strokeWidth="2"
                vectorEffect="non-scaling-stroke" />
            </svg>
          ) : (
            <p className="muted">No sessions in this range yet.</p>
          )}
        </div>
        <p className="muted" style={{ fontSize: '0.8rem' }}>
          Stress history · {filteredSessions.length} session{filteredSessions.length === 1 ? '' : 's'}
        </p>
      </section>

      {/* Recommended + all tests */}
      <div className="dashboard-section">
        <p className="section-title">Recommended tests</p>
        <div className="test-grid">
          {recommended.map((t) => (
            <Link key={t!.id} to={`/test/${t!.id}`} className="test-card">
              <span className="test-card-name">{t!.name}</span>
              <span className="test-card-desc">{t!.description}</span>
              <span className="test-card-dur">{t!.durationSec}s</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="dashboard-section">
        <p className="section-title">All testing options</p>
        <div className="test-grid">
          {GENERAL_TESTS.map((t) => (
            <Link key={t.id} to={`/test/${t.id}`} className="test-card">
              <span className="test-card-name">{t.name}</span>
              <span className="test-card-desc">{t.description}</span>
              <span className="test-card-dur">{t.durationSec}s</span>
            </Link>
          ))}
        </div>
      </div>

      <p className="dashboard-footer">
        <Link to="/assessments">Open full test library →</Link>
        {' · '}
        <Link to="/history">Session history →</Link>
        {' · '}
        <Link to="/about">About stress score →</Link>
        {' · '}
        <Link to="/adaptive-music">Adaptive Calm Music →</Link>
      </p>
    </div>
  )
}
