import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { useDevices } from '@/hooks/useDevices'
import { getStressLabel, getStressColor } from '@/lib/stress'
import { TEST_TYPES } from '@/lib/constants'
import './Dashboard.css'

export default function Dashboard() {
  const { user } = useUser()
  const { sessions, loading } = useUserSessions(user?.localId ?? null)
  const { devices, loading: devicesLoading } = useDevices()
  const recent = sessions.slice(0, 5)
  const testTypeName = (id: string) => TEST_TYPES.find((t) => t.id === id)?.name ?? id

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <p className="dashboard-intro">
        Wear your EEG headband, pick a device below, and run a test to see your stress level and get calming music suggestions.
      </p>

      <section className="dashboard-section">
        <h2>Quick start</h2>
        <Link to="/test" className="card card-action">
          <span className="card-action-icon">▶</span>
          <span>Run EEG test</span>
          <span className="card-action-desc">Select device → Choose test type → Get song recommendations</span>
        </Link>
      </section>

      <section className="dashboard-section">
        <h2>Available devices</h2>
        {devicesLoading ? (
          <p className="muted">Loading devices…</p>
        ) : devices.length === 0 ? (
          <p className="muted">
            No devices in Firebase yet. Add a <code>devices</code> node in Realtime Database with device IDs (and optional <code>name</code>, <code>lastSeen</code>).
            Your EEG hardware should also write live data to <code>eeg_live/&lt;deviceId&gt;</code>.
          </p>
        ) : (
          <ul className="device-list">
            {devices.map((d) => (
              <li key={d.id} className="device-item">
                <span className="device-name">{d.name ?? d.id}</span>
                <span className="device-id">{d.id}</span>
                {d.lastSeen != null && (
                  <span className="device-seen">Last seen: {new Date(d.lastSeen).toLocaleString()}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dashboard-section">
        <h2>Recent tests</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : recent.length === 0 ? (
          <p className="muted">No tests yet. Run your first test from the link above.</p>
        ) : (
          <ul className="session-list">
            {recent.map((s) => (
              <li key={s.id} className="session-item">
                <span className="session-type">{testTypeName(s.testType)}</span>
                <span
                  className="session-level"
                  style={{ color: getStressColor((s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate') }}
                >
                  {getStressLabel((s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate')}
                </span>
                <span className="session-time">{new Date(s.startTime).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
        {sessions.length > 0 && (
          <Link to="/history" className="link-more">View all history →</Link>
        )}
      </section>
    </div>
  )
}
