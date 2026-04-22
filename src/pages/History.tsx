import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { GENERAL_TESTS } from '@/lib/constants'
import { getStressLabel, getStressColor } from '@/lib/stress'
import './History.css'

const TEST_ICON: Record<string, string> = {
  resting: '🧘', relaxation: '🌊', cognitive: '🧮', stress: '⚡', emotional: '💛',
}

function timeAgo(date: Date): string {
  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return date.toLocaleDateString()
}

export default function History() {
  const { user } = useUser()
  const { sessions, loading } = useUserSessions(user?.localId ?? null)

  const testTypeName = (id: string) => GENERAL_TESTS.find((t) => t.id === id)?.name ?? id

  const total = sessions.length
  const calmCount     = sessions.filter((s) => s.finalStressLevel === 'calm').length
  const moderateCount = sessions.filter((s) => s.finalStressLevel === 'moderate').length
  const stressCount   = sessions.filter((s) => s.finalStressLevel === 'stress').length
  const avgIndex = sessions.length > 0
    ? sessions.reduce((a, s) => a + (s.avgStressIndex ?? 0), 0) / sessions.length
    : 0

  return (
    <div className="history-page">
      <div className="history-header fade-in-up">
        <p className="history-eyebrow">Your archive</p>
        <h1>Test <span className="gradient-text">history</span></h1>
        <p className="history-intro">All your saved EEG test sessions — keep tracking to see patterns.</p>
      </div>

      {!loading && sessions.length > 0 && (
        <div className="history-stats stagger">
          <div className="history-stat">
            <span className="history-stat-label">Total sessions</span>
            <span className="history-stat-num">{total}</span>
          </div>
          <div className="history-stat">
            <span className="history-stat-label">Avg stress index</span>
            <span className="history-stat-num">{avgIndex.toFixed(2)}</span>
          </div>
          <div className="history-stat history-stat-calm">
            <span className="history-stat-label">🌿 Calm</span>
            <span className="history-stat-num">{calmCount}</span>
          </div>
          <div className="history-stat history-stat-mod">
            <span className="history-stat-label">⚖️ Moderate</span>
            <span className="history-stat-num">{moderateCount}</span>
          </div>
          <div className="history-stat history-stat-stress">
            <span className="history-stat-label">⚠️ Stressed</span>
            <span className="history-stat-num">{stressCount}</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="history-empty">
          <p className="muted">Loading your sessions…</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="history-empty fade-in">
          <span className="history-empty-icon" aria-hidden="true">📭</span>
          <p className="history-empty-title">No sessions yet</p>
          <p className="muted">Run a test and it'll show up here.</p>
        </div>
      ) : (
        <div className="history-list stagger">
          {sessions.map((s) => {
            const level = (s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate'
            const color = getStressColor(level)
            return (
              <div key={s.id} className="history-card" style={{ '--level-color': color } as React.CSSProperties}>
                <div className="history-card-main">
                  <span className="history-icon" aria-hidden="true">{TEST_ICON[s.testType] ?? '🧠'}</span>
                  <div className="history-card-body">
                    <div className="history-card-header">
                      <span className="history-type">{testTypeName(s.testType)}</span>
                      <span className="history-level" style={{ color }}>
                        {getStressLabel(level)}
                      </span>
                    </div>
                    <div className="history-card-meta">
                      <span>📅 {new Date(s.startTime).toLocaleString()}</span>
                      <span className="history-ago">{timeAgo(new Date(s.startTime))}</span>
                    </div>
                    <div className="history-card-meta">
                      <span>📟 Device {s.deviceId}</span>
                      <span>📊 {s.readings?.length ?? 0} readings</span>
                      {s.avgStressIndex != null && (
                        <span>📈 Avg {s.avgStressIndex.toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
