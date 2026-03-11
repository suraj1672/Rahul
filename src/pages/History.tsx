import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { GENERAL_TESTS } from '@/lib/constants'
import { getStressLabel, getStressColor } from '@/lib/stress'
import './History.css'

export default function History() {
  const { user } = useUser()
  const { sessions, loading } = useUserSessions(user?.localId ?? null)

  const testTypeName = (id: string) => GENERAL_TESTS.find((t) => t.id === id)?.name ?? id

  return (
    <div className="history-page">
      <h1>Test history</h1>
      <p className="history-intro">All your saved EEG test sessions.</p>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : sessions.length === 0 ? (
        <p className="muted">No sessions yet. Run a test and save it from the results page.</p>
      ) : (
        <div className="history-list">
          {sessions.map((s) => (
            <div key={s.id} className="history-card">
              <div className="history-card-header">
                <span className="history-type">{testTypeName(s.testType)}</span>
                <span
                  className="history-level"
                  style={{ color: getStressColor((s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate') }}
                >
                  {getStressLabel((s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate')}
                </span>
              </div>
              <div className="history-card-meta">
                <span>{new Date(s.startTime).toLocaleString()}</span>
                <span>Device: {s.deviceId}</span>
                <span>{s.readings?.length ?? 0} readings</span>
                {s.avgStressIndex != null && (
                  <span>Avg stress index: {s.avgStressIndex.toFixed(2)}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
