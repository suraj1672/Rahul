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
      <div className="dashboard-header">
        <h1>Welcome back, {user?.name} 👋</h1>
        <p className="dashboard-intro">
          Recommended tests based on: <strong>{reasonLabel}</strong>
        </p>
      </div>

      {/* ── Live sensor panel ──────────────────────────────── */}
      <div className="sensor-panel">
        <div className="sensor-panel-top">
          <h2>
            <span className="live-dot" />
            Live sensor data
          </h2>
          {lastUpdated && <span className="muted">Updated {lastUpdated}</span>}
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
              Firebase: <code>{DB_PATHS.eegLive(activeSensorId)}</code>
            </p>
          )}
        </div>

        {sensorError && <p className="sensor-error">⚠ {sensorError}</p>}

        {activeSensorId && !sensorError && (
          <div className="sensor-values-card">
            {!hasData ? (
              <p className="muted">Waiting for data from NodeMCU {activeSensorId}…</p>
            ) : (
              <div className="sensor-values">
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
        <p className="section-title">Recommended for you</p>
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

      {/* ── All tests ─────────────────────────────────────── */}
      <div className="dashboard-section">
        <p className="section-title">All tests</p>
        <div className="test-grid">
          {general.map((t) => (
            <Link key={t.id} to={`/test/${t.id}`} className="test-card">
              <span className="test-card-name">{t.name}</span>
              <span className="test-card-desc">{t.description}</span>
              <span className="test-card-dur">{t.durationSec}s</span>
            </Link>
          ))}
        </div>
      </div>

      <p className="dashboard-footer">
        <Link to="/history">View test history →</Link>
      </p>
    </div>
  )
}
