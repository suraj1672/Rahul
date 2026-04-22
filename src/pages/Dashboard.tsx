import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { GENERAL_TESTS, REASON_RECOMMENDED_TESTS, REASONS, DB_PATHS } from '@/lib/constants'
import type { GeneralTestId, ReasonId } from '@/lib/constants'
import './Dashboard.css'

function getTestById(id: GeneralTestId) {
  return GENERAL_TESTS.find((t) => t.id === id)
}

const TEST_ACCENT: Record<GeneralTestId, { gradient: string; icon: string }> = {
  resting:    { gradient: 'linear-gradient(135deg, #0c2a4a 0%, #0d3d5c 100%)', icon: '🧘' },
  relaxation: { gradient: 'linear-gradient(135deg, #0c3030 0%, #054040 100%)', icon: '🌊' },
  cognitive:  { gradient: 'linear-gradient(135deg, #1a1a40 0%, #0e0e30 100%)', icon: '🧮' },
  stress:     { gradient: 'linear-gradient(135deg, #3d0a0a 0%, #2a0404 100%)', icon: '⚡' },
  emotional:  { gradient: 'linear-gradient(135deg, #2d1a00 0%, #3d1a10 100%)', icon: '💛' },
}

function formatValue(v: unknown): string {
  if (v == null) return '–'
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(3)
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function flattenEntries(input: unknown, prefix = ''): Array<{ key: string; value: unknown }> {
  if (!input || typeof input !== 'object' || Array.isArray(input))
    return [{ key: prefix || 'value', value: input }]
  const out: Array<{ key: string; value: unknown }> = []
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    const nextKey = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v))
      out.push(...flattenEntries(v, nextKey))
    else
      out.push({ key: nextKey, value: v })
  }
  return out
}

export default function Dashboard() {
  const { user } = useUser()
  const { devices, loading: devicesLoading } = useDevices()
  const [sensorDeviceId, setSensorDeviceId] = useState('')
  const [sensorManualId, setSensorManualId] = useState('')
  const activeSensorId = sensorDeviceId || (sensorManualId.trim() || null)
  const { data: liveSensorData, error: sensorError } = useEegLive(activeSensorId)

  useEffect(() => {
    if (!sensorDeviceId && !sensorManualId.trim() && devices.length > 0)
      setSensorDeviceId(devices[0].id)
  }, [devices, sensorDeviceId, sensorManualId])

  const reason = (user?.reason ?? 'curious') as ReasonId
  const recommendedIds = REASON_RECOMMENDED_TESTS[reason] ?? ['resting', 'relaxation']
  const recommended = recommendedIds.map((id) => getTestById(id)).filter(Boolean)
  const general = [...GENERAL_TESTS]
  const reasonLabel = REASONS.find((r) => r.id === reason)?.label ?? 'Your goals'
  const sensorEntries = flattenEntries(liveSensorData)
  const hasData = sensorEntries.length > 0 && !(sensorEntries.length === 1 && sensorEntries[0].value == null)

  const ts = liveSensorData && typeof liveSensorData === 'object' && 'ts' in liveSensorData
    ? (liveSensorData as { ts?: number }).ts
    : null
  const lastUpdated = typeof ts === 'number'
    ? new Date(ts < 1e12 ? ts * 1000 : ts).toLocaleTimeString()
    : null

  return (
    <div className="dashboard">
      <div className="dashboard-header fade-in-up">
        <p className="dashboard-greeting">Welcome back</p>
        <h1>
          Hi, <span className="gradient-text">{user?.name}</span>
          <span className="dashboard-wave" aria-hidden="true">👋</span>
        </h1>
        <p className="dashboard-intro">
          Recommended tests based on <strong>{reasonLabel}</strong>
        </p>
      </div>

      {/* ── Live sensor panel ──────────────────────────────── */}
      <div className="sensor-panel fade-in-up">
        <div className="sensor-panel-top">
          <h2>
            <span className="live-dot" />
            Live sensor data
          </h2>
          {lastUpdated && <span className="sensor-updated-pill">Updated {lastUpdated}</span>}
        </div>

        <div className="sensor-device-select">
          <label>Select NodeMCU device</label>
          {devicesLoading ? (
            <p className="muted">Scanning Firebase for devices…</p>
          ) : devices.length > 0 ? (
            <div className="device-pill-list">
              {devices.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`device-pill ${sensorDeviceId === d.id && !sensorManualId.trim() ? 'active' : ''}`}
                  onClick={() => { setSensorDeviceId(d.id); setSensorManualId('') }}
                >
                  <span className="device-pill-dot" />
                  {d.id}
                </button>
              ))}
            </div>
          ) : null}
          <input
            type="text"
            placeholder="Or type device ID (e.g. 1, 2, latest)"
            value={sensorManualId}
            onChange={(e) => { setSensorManualId(e.target.value); if (e.target.value.trim()) setSensorDeviceId('') }}
            className="sensor-manual-id"
          />
          {activeSensorId && (
            <p className="sensor-path">
              Firebase path <code>{DB_PATHS.eegLive(activeSensorId)}</code>
            </p>
          )}
        </div>

        {sensorError && <p className="sensor-error">⚠ {sensorError}</p>}

        {activeSensorId && !sensorError && (
          <div className="sensor-values-card">
            {!hasData ? (
              <div className="sensor-waiting">
                <div className="sensor-waiting-pulse" />
                <p className="muted">Waiting for data from NodeMCU <strong>{activeSensorId}</strong>…</p>
              </div>
            ) : (
              <div className="sensor-values stagger">
                {sensorEntries.map(({ key, value }) => (
                  <div key={key} className="sensor-row">
                    <span className="sensor-key">{key}</span>
                    <span className="sensor-value">{formatValue(value)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Recommended tests ─────────────────────────────── */}
      <div className="dashboard-section">
        <div className="section-title-row">
          <p className="section-title">✨ Recommended for you</p>
          <span className="section-hint">Based on your goals</span>
        </div>
        <div className="test-grid stagger">
          {recommended.map((t) => {
            const accent = TEST_ACCENT[t!.id as GeneralTestId]
            return (
              <Link key={t!.id} to={`/test/${t!.id}`} className="test-card test-card-featured" style={{ background: accent.gradient }}>
                <span className="test-card-icon">{accent.icon}</span>
                <span className="test-card-name">{t!.name}</span>
                <span className="test-card-desc">{t!.description}</span>
                <span className="test-card-footer">
                  <span className="test-card-dur">{t!.durationSec}s</span>
                  <span className="test-card-go">Start →</span>
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      {/* ── All tests ─────────────────────────────────────── */}
      <div className="dashboard-section">
        <div className="section-title-row">
          <p className="section-title">🧪 All tests</p>
          <span className="section-hint">Explore every experiment</span>
        </div>
        <div className="test-grid stagger">
          {general.map((t) => {
            const accent = TEST_ACCENT[t.id as GeneralTestId]
            return (
              <Link key={t.id} to={`/test/${t.id}`} className="test-card">
                <span className="test-card-icon-sm" aria-hidden="true">{accent.icon}</span>
                <span className="test-card-name">{t.name}</span>
                <span className="test-card-desc">{t.description}</span>
                <span className="test-card-footer">
                  <span className="test-card-dur">{t.durationSec}s</span>
                  <span className="test-card-go">Start →</span>
                </span>
              </Link>
            )
          })}
        </div>
      </div>

      <p className="dashboard-footer">
        <Link to="/history" className="dashboard-footer-link">
          View test history <span aria-hidden="true">→</span>
        </Link>
      </p>
    </div>
  )
}
