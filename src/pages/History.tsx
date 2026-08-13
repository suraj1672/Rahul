import { useMemo, useState } from 'react'
import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { useMusicSessions } from '@/hooks/useMusicSessions'
import { getTestById } from '@/lib/constants'
import { getStressLabel, getStressColor } from '@/lib/stress'
import './History.css'

type FilterKind = 'all' | 'assessment' | 'adaptive_music'

export default function History() {
  const { user } = useUser()
  const { sessions, loading } = useUserSessions(user?.localId ?? null)
  const { sessions: musicSessions, loading: musicLoading } = useMusicSessions(user?.localId ?? null)
  const [kind, setKind] = useState<FilterKind>('all')
  const [outcome, setOutcome] = useState('all')

  const testTypeName = (id: string) => getTestById(id)?.name ?? id

  const rows = useMemo(() => {
    const assessments = sessions.map((s) => ({
      id: s.id,
      kind: 'assessment' as const,
      title: testTypeName(s.testType),
      start: s.startTime,
      duration: s.durationSec ?? Math.round(((s.endTime ?? s.startTime) - s.startTime) / 1000),
      initial: s.stressScore,
      final: s.stressScore,
      reduction: undefined as number | undefined,
      outcome: s.finalStressLevel,
      music: s.recommendedMusic?.join(', '),
      rating: undefined as number | undefined,
      tempo: undefined as number | undefined,
      instrument: undefined as string | undefined,
      bands: s.eegBands,
      feedback: s.userFeedback,
      level: (s.finalStressLevel as 'calm' | 'moderate' | 'stress') ?? 'moderate',
    }))
    const music = musicSessions.map((s) => ({
      id: s.sessionId,
      kind: 'adaptive_music' as const,
      title: 'Adaptive Calm Music',
      start: s.startedAt,
      duration: s.durationSec ?? 0,
      initial: s.initialStress,
      final: s.finalStress,
      reduction: s.stressReduction,
      outcome: s.outcome,
      music: s.bestInstrument,
      rating: s.userRating,
      tempo: s.bestTempo,
      instrument: s.bestInstrument,
      bands: undefined,
      feedback: s.userFeedback,
      level: (s.finalStress != null && s.finalStress <= 33 ? 'calm' : s.finalStress != null && s.finalStress <= 66 ? 'moderate' : 'stress') as 'calm' | 'moderate' | 'stress',
    }))
    return [...assessments, ...music]
      .filter((r) => kind === 'all' || r.kind === kind)
      .filter((r) => outcome === 'all' || r.outcome === outcome)
      .sort((a, b) => b.start - a.start)
  }, [sessions, musicSessions, kind, outcome])

  return (
    <div className="history-page">
      <h1>Session History</h1>
      <p className="history-intro">
        Assessment sessions and adaptive music sessions, including stress change, music used, and ratings.
      </p>

      <div className="history-filters">
        <select value={kind} onChange={(e) => setKind(e.target.value as FilterKind)}>
          <option value="all">All types</option>
          <option value="assessment">Assessments</option>
          <option value="adaptive_music">Adaptive music</option>
        </select>
        <select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="all">All outcomes</option>
          <option value="improved">Improved</option>
          <option value="unchanged">Unchanged</option>
          <option value="worsened">Worsened</option>
          <option value="calm">Calm</option>
          <option value="moderate">Moderate</option>
          <option value="stress">Stress</option>
        </select>
      </div>

      {loading || musicLoading ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="muted">No sessions yet. Run an assessment or an Adaptive Calm Music session.</p>
      ) : (
        <div className="history-list">
          {rows.map((s) => {
            const date = new Date(s.start)
            return (
              <div key={s.id} className="history-card">
                <div className="history-card-header">
                  <span className="history-type">{s.title}</span>
                  <span className="history-level" style={{ color: getStressColor(s.level) }}>
                    {s.kind === 'adaptive_music' && s.reduction != null
                      ? `${s.reduction}% change`
                      : s.initial != null
                        ? `Score ${s.initial}`
                        : getStressLabel(s.level)}
                  </span>
                </div>
                <div className="history-card-meta">
                  <span>{date.toLocaleDateString()} · {date.toLocaleTimeString()}</span>
                  <span>Duration: {s.duration}s</span>
                  {s.initial != null && <span>Initial: {s.initial}</span>}
                  {s.final != null && s.kind === 'adaptive_music' && <span>Final: {s.final}</span>}
                  {s.tempo != null && <span>Best tempo: {s.tempo}</span>}
                  {s.instrument && <span>Best instrument: {s.instrument}</span>}
                  {s.rating != null && <span>Rating: {s.rating}/5</span>}
                </div>
                {s.bands && (
                  <div className="history-bands">
                    α {(s.bands.alpha ?? 0).toFixed(3)} · β {(s.bands.beta ?? 0).toFixed(3)} · θ {(s.bands.theta ?? 0).toFixed(3)}
                  </div>
                )}
                {s.music && <p className="history-music">Music: {s.music}</p>}
                {s.feedback && <p className="history-feedback">Feedback: {s.feedback}</p>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
