import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { useEegLive } from '@/hooks/useEegLive'
import { BRAIN_STATE_LABELS, getTestById } from '@/lib/constants'
import { getDominantBrainState, stressScoreFromIndex } from '@/lib/stress'
import './TestResultsAnalysis.css'

function BandTable({ bands }: { bands?: { delta?: number; theta?: number; alpha?: number; beta?: number; gamma?: number } }) {
  if (!bands) return <p className="muted">No band data.</p>
  const rows = [
    ['Delta', bands.delta],
    ['Theta', bands.theta],
    ['Alpha', bands.alpha],
    ['Beta', bands.beta],
    ['Gamma', bands.gamma],
  ] as const
  return (
    <table className="results-table">
      <thead>
        <tr><th>Band</th><th>Relative power</th></tr>
      </thead>
      <tbody>
        {rows.map(([name, v]) => (
          <tr key={name}>
            <td>{name}</td>
            <td>{v != null ? v.toFixed(4) : '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function TestResultsAnalysis() {
  const { user, baseline, selectedDeviceId } = useUser()
  const { sessions, loading } = useUserSessions(user?.localId ?? null)
  const { data: live, bands, history } = useEegLive(selectedDeviceId || null)
  const liveState = getDominantBrainState(bands)
  const latest = sessions[0]

  return (
    <div className="results-analysis-page">
      <h1>More about test results</h1>
      <p className="results-intro">
        Deeper view of band values, stress scores, and how sessions compare to your baseline.
      </p>

      <div className="results-tabs-note">
        Live analysis · device <code>{selectedDeviceId || 'not selected'}</code>
        {' · '}
        <Link to="/about">How scoring works</Link>
      </div>

      <section className="results-card">
        <h2>Live values</h2>
        <div className="results-live-grid">
          <div>
            <span>Stress index</span>
            <strong>{typeof live?.stressIndex === 'number' ? live.stressIndex.toFixed(3) : '–'}</strong>
          </div>
          <div>
            <span>Stress score</span>
            <strong>
              {typeof live?.stressIndex === 'number' ? stressScoreFromIndex(live.stressIndex) : '–'}
            </strong>
          </div>
          <div>
            <span>Dominant Hz</span>
            <strong>{typeof live?.dominantHz === 'number' ? live.dominantHz.toFixed(1) : '–'}</strong>
          </div>
          <div>
            <span>Brain state</span>
            <strong>{BRAIN_STATE_LABELS[liveState]}</strong>
          </div>
          <div>
            <span>Samples buffered</span>
            <strong>{history.length}</strong>
          </div>
        </div>
        <BandTable bands={bands} />
      </section>

      {baseline && (
        <section className="results-card">
          <h2>Saved baseline</h2>
          <BandTable
            bands={{
              alpha: baseline.alpha,
              beta: baseline.beta,
              theta: baseline.theta,
            }}
          />
          <p className="muted">
            β/α ratio {baseline.betaAlphaRatio.toFixed(3)} · baseline stress {baseline.stressScore} · saved{' '}
            {new Date(baseline.savedAt).toLocaleString()}
          </p>
        </section>
      )}

      <section className="results-card">
        <h2>Recent session detail</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : !latest ? (
          <p className="muted">No sessions yet. <Link to="/assessments">Run an assessment</Link>.</p>
        ) : (
          <>
            <p>
              <strong>{getTestById(latest.testType)?.name ?? latest.testType}</strong>
              {' · '}
              {new Date(latest.startTime).toLocaleString()}
              {' · '}
              {latest.durationSec ?? '–'}s
            </p>
            <div className="results-live-grid">
              <div>
                <span>Stress score</span>
                <strong>{latest.stressScore ?? '–'}</strong>
              </div>
              <div>
                <span>Level</span>
                <strong>{latest.finalStressLevel ?? '–'}</strong>
              </div>
              <div>
                <span>Brain state</span>
                <strong>{latest.brainState?.replace('_', ' ') ?? '–'}</strong>
              </div>
              <div>
                <span>Music</span>
                <strong>{latest.recommendedMusic?.join(', ') || '–'}</strong>
              </div>
            </div>
            <BandTable bands={latest.eegBands} />
            {latest.userFeedback && (
              <p className="muted">Feedback: {latest.userFeedback}</p>
            )}
          </>
        )}
      </section>

      <section className="results-card">
        <h2>Session history summary</h2>
        {sessions.length === 0 ? (
          <p className="muted">No history yet.</p>
        ) : (
          <table className="results-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Test</th>
                <th>Score</th>
                <th>Bands (α/β/θ)</th>
              </tr>
            </thead>
            <tbody>
              {sessions.slice(0, 10).map((s) => (
                <tr key={s.id}>
                  <td>{new Date(s.startTime).toLocaleDateString()}</td>
                  <td>{getTestById(s.testType)?.name ?? s.testType}</td>
                  <td>{s.stressScore ?? s.finalStressLevel ?? '–'}</td>
                  <td>
                    {s.eegBands
                      ? `${(s.eegBands.alpha ?? 0).toFixed(2)} / ${(s.eegBands.beta ?? 0).toFixed(2)} / ${(s.eegBands.theta ?? 0).toFixed(2)}`
                      : '–'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p style={{ marginTop: '0.75rem' }}><Link to="/history">Open full history →</Link></p>
      </section>
    </div>
  )
}
