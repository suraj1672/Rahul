import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { GENERAL_TESTS, REASON_RECOMMENDED_TESTS, REASONS } from '@/lib/constants'
import type { GeneralTestId, ReasonId } from '@/lib/constants'
import { DB_PATHS } from '@/lib/constants'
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

export default function Dashboard() {
  const { user } = useUser()
  const { devices, loading: devicesLoading } = useDevices()
  const [sensorDeviceId, setSensorDeviceId] = useState(devices[0]?.id ?? '')
  const [sensorManualId, setSensorManualId] = useState('')
  const activeSensorId = sensorDeviceId || (sensorManualId.trim() || null)
  const { data: liveSensorData, error: sensorError } = useEegLive(activeSensorId)

  const reason = (user?.reason ?? 'curious') as ReasonId
  const recommendedIds = REASON_RECOMMENDED_TESTS[reason] ?? ['resting', 'relaxation']
  const recommended = recommendedIds.map((id) => getTestById(id)).filter(Boolean)
  const general = [...GENERAL_TESTS]
  const reasonLabel = REASONS.find((r) => r.id === reason)?.label ?? 'Your goals'

  const sensorEntries = liveSensorData && typeof liveSensorData === 'object' && !Array.isArray(liveSensorData)
    ? Object.entries(liveSensorData)
    : []

  return (
    <div className="dashboard">
      <h1>Test dashboard</h1>
      <p className="dashboard-intro">
        Choose a test below. Recommended tests are based on why you came: <strong>{reasonLabel}</strong>.
      </p>

      <section className="dashboard-section dashboard-sensors">
        <h2>Live sensor data</h2>
        <p className="dashboard-sensors-intro">
          Connect your device and select it below to see real-time values from Firebase.
        </p>
        <div className="sensor-device-select">
          <label>Device</label>
          {devices.length > 0 && (
            <select
              value={sensorDeviceId}
              onChange={(e) => {
                setSensorDeviceId(e.target.value)
                if (e.target.value) setSensorManualId('')
              }}
              disabled={devicesLoading}
            >
              <option value="">Select device…</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name ?? d.id}</option>
              ))}
            </select>
          )}
          <input
            type="text"
            placeholder="Or type device ID (Firebase path)"
            value={sensorManualId}
            onChange={(e) => {
              setSensorManualId(e.target.value)
              if (e.target.value.trim()) setSensorDeviceId('')
            }}
            className="sensor-manual-id"
          />
          {activeSensorId && (
            <p className="sensor-path muted">
              Reading from: <code>{DB_PATHS.eegLive(activeSensorId)}</code>
            </p>
          )}
        </div>
        {sensorError && (
          <p className="sensor-error">Error: {sensorError}</p>
        )}
        {activeSensorId && !sensorError && (
          <div className="sensor-values-card">
            {sensorEntries.length === 0 ? (
              <p className="muted">Waiting for data… Make sure your device is writing to this path.</p>
            ) : (
              <>
                <div className="sensor-values">
                  {sensorEntries.map(([key, value]) => (
                    <div key={key} className="sensor-row">
                      <span className="sensor-key">{key}</span>
                      <span className="sensor-value">{formatValue(value)}</span>
                    </div>
                  ))}
                </div>
                {liveSensorData && typeof liveSensorData === 'object' && 'timestamp' in liveSensorData && (() => {
                  const ts = (liveSensorData as { timestamp?: number }).timestamp
                  if (typeof ts !== 'number') return null
                  const ms = ts < 1e12 ? ts * 1000 : ts
                  return (
                    <p className="sensor-updated muted">
                      Last updated: {new Date(ms).toLocaleTimeString()}
                    </p>
                  )
                })()}
              </>
            )}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <h2>Recommended for you</h2>
        <div className="test-grid">
          {recommended.map((t) => (
            <Link key={t!.id} to={`/test/${t!.id}`} className="card test-card">
              <span className="test-card-name">{t!.name}</span>
              <span className="test-card-desc">{t!.description}</span>
              <span className="test-card-dur">{t!.durationSec}s</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section">
        <h2>All tests</h2>
        <div className="test-grid">
          {general.map((t) => (
            <Link key={t.id} to={`/test/${t.id}`} className="card test-card">
              <span className="test-card-name">{t.name}</span>
              <span className="test-card-desc">{t.description}</span>
              <span className="test-card-dur">{t.durationSec}s</span>
            </Link>
          ))}
        </div>
      </section>

      <p className="dashboard-footer">
        <Link to="/history">View test history →</Link>
      </p>
    </div>
  )
}
