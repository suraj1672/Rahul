import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { useAdaptiveSession } from '@/hooks/useAdaptiveSession'
import { saveAdaptationEvent, saveGeneratedTrack, saveMusicSession } from '@/hooks/useMusicSessions'
import { DB_PATHS } from '@/lib/constants'
import { STRESS_CATEGORY_LABELS } from '@/config/stressConfig'
import './AdaptiveMusic.css'

export default function AdaptiveMusic() {
  const { user, baseline, selectedDeviceId, setSelectedDeviceId } = useUser()
  const { devices } = useDevices()
  const [manualId, setManualId] = useState('')
  const [simulate, setSimulate] = useState(false)
  const [consent, setConsent] = useState(false)
  const [feedback, setFeedback] = useState({
    feltCalmer: '',
    liked: '',
    tempo: '',
    instrument: '',
    rating: 3,
    notes: '',
  })
  const [saved, setSaved] = useState(false)

  const deviceId = selectedDeviceId || manualId.trim() || devices[0]?.id || ''
  const { data: live, error, history, bands, hasSignal } = useEegLive(simulate ? null : deviceId || null)
  const { snap, liveState, volume, setVolume, start, pause, resume, stop, regenerate, reset, categoryLabel } =
    useAdaptiveSession({ live, baseline, simulate })

  const connected = simulate || (hasSignal && !error)
  const state = snap.state ?? liveState
  const reduction = snap.reductionPct

  const wavePath = useMemo(() => {
    const pts = snap.stressHistory
    if (pts.length < 2) return ''
    return pts.map((p, i) => {
      const x = (i / (pts.length - 1)) * 100
      const y = 100 - Math.min(100, p.score) * 0.85 - 5
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    }).join(' ')
  }, [snap.stressHistory])

  const handleDevice = (id: string) => {
    setSelectedDeviceId(id)
    setManualId('')
  }

  const handleSave = async () => {
    if (!user?.localId || snap.initialStress == null) return
    const sessionId = 'msess_' + Date.now()
    await saveMusicSession({
      sessionId,
      userId: user.localId,
      deviceId: simulate ? 'sim' : deviceId,
      assessmentType: 'adaptive_music',
      startedAt: Date.now() - snap.elapsedSec * 1000,
      endedAt: Date.now(),
      initialStress: snap.initialStress,
      finalStress: snap.currentStress ?? snap.initialStress,
      stressReduction: snap.reductionPct ?? 0,
      outcome: snap.outcome ?? 'unchanged',
      tracksGenerated: snap.tracks.length,
      bestTempo: snap.bestTempo ?? snap.params?.tempo,
      bestInstrument: snap.bestInstrument ?? snap.params?.instrument,
      durationSec: snap.elapsedSec,
      userRating: feedback.rating,
      userFeedback: feedback.notes,
      likedMusic: feedback.liked === 'yes',
      feltCalmer: feedback.feltCalmer === 'yes',
      tempoFeedback: feedback.tempo,
      preferredInstrument: feedback.instrument,
    })
    for (const [i, track] of snap.tracks.entries()) {
      await saveGeneratedTrack(user.localId, {
        trackId: `track_${sessionId}_${i}`,
        sessionId,
        tempo: track.params.tempo,
        key: track.params.key,
        scale: track.params.scale,
        instrument: track.params.instrument,
        durationSeconds: track.params.durationSeconds,
        fileUrl: track.midiUrl,
        stressBefore: snap.initialStress,
        stressAfter: snap.currentStress ?? undefined,
        createdAt: Date.now(),
        params: track.params,
      })
    }
    for (const ev of snap.events) {
      await saveAdaptationEvent(user.localId, sessionId, ev)
    }
    setSaved(true)
  }

  return (
    <div className="adaptive-page">
      <div className="adaptive-header">
        <h1>Adaptive Calm Music</h1>
        <p>
          NeuroCalm uses live EEG and your personal baseline to estimate stress, generate calming music,
          and gradually adapt it. This is a wellness research tool, not a medical diagnosis.
        </p>
      </div>

      <section className="adaptive-card">
        <h2>Device</h2>
        <div className={`status-pill ${connected ? 'on' : 'off'}`}>
          {simulate ? '● Simulation mode' : connected ? '● Connected · live Firebase data' : '○ Waiting for live data'}
        </div>
        <div className="device-pill-list">
          {devices.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`device-pill ${deviceId === d.id && !manualId ? 'active' : ''}`}
              onClick={() => handleDevice(d.id)}
            >
              {d.id}
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Device ID"
          value={manualId}
          onChange={(e) => { setManualId(e.target.value); if (e.target.value.trim()) setSelectedDeviceId(e.target.value.trim()) }}
        />
        {deviceId && !simulate && (
          <p className="muted">Firebase: <code>{DB_PATHS.eegLive(deviceId)}</code></p>
        )}
        {error && <p className="sensor-error">⚠ {error}</p>}
        <label className="adaptive-check">
          <input type="checkbox" checked={simulate} onChange={(e) => setSimulate(e.target.checked)} />
          Demo without device (simulation only — not used as real EEG)
        </label>
        <p className="muted">Signal samples buffered: {simulate ? snap.stressHistory.length : history.length}</p>
      </section>

      <div className="adaptive-grid">
        <section className="adaptive-card">
          <h2>Live EEG</h2>
          <div className="band-mini">
            {(['delta', 'theta', 'alpha', 'beta', 'gamma'] as const).map((k) => (
              <div key={k}>
                <span>{k}</span>
                <strong>{(state?.features[k] ?? bands[k] ?? 0).toFixed(3)}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="adaptive-card">
          <h2>Mental state</h2>
          <div className="band-mini">
            <div><span>Stress</span><strong>{state?.stressScore ?? '–'}</strong></div>
            <div><span>Category</span><strong>{state ? STRESS_CATEGORY_LABELS[state.stressCategory] : categoryLabel}</strong></div>
            <div><span>Relaxation</span><strong>{state?.relaxationScore ?? '–'}</strong></div>
            <div><span>Arousal</span><strong>{state?.arousal ?? '–'}</strong></div>
            <div><span>Valence</span><strong>{state?.valence ?? '–'}</strong></div>
            <div><span>Cognitive load</span><strong>{state?.cognitiveLoad ?? '–'}</strong></div>
            <div><span>vs baseline</span><strong>{state?.baselineDeviation ?? '–'}</strong></div>
            <div><span>Confidence</span><strong>{state ? Math.round(state.confidence * 100) : 0}%</strong></div>
          </div>
        </section>
      </div>

      <section className="adaptive-card">
        <h2>Generated music</h2>
        <div className="band-mini">
          <div><span>Tempo</span><strong>{snap.params?.tempo ?? '–'} BPM</strong></div>
          <div><span>Key / scale</span><strong>{snap.params ? `${snap.params.key} ${snap.params.scale}` : '–'}</strong></div>
          <div><span>Instrument</span><strong>{snap.params?.instrument ?? '–'}</strong></div>
          <div><span>Energy</span><strong>{snap.params?.energy ?? '–'}</strong></div>
          <div><span>Track</span><strong>{snap.trackNumber || '–'}</strong></div>
          <div><span>Adaptation</span><strong>{snap.reason?.replace('_', ' ') ?? '–'}</strong></div>
        </div>
        <label className="volume-row">
          Volume
          <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
        </label>
      </section>

      <section className="adaptive-card">
        <h2>Progress</h2>
        <div className="band-mini">
          <div><span>Before</span><strong>{snap.initialStress ?? '–'}</strong></div>
          <div><span>During</span><strong>{snap.duringStress ?? '–'}</strong></div>
          <div><span>Now</span><strong>{snap.currentStress ?? '–'}</strong></div>
          <div><span>Reduction</span><strong>{reduction != null ? `${reduction}%` : '–'}</strong></div>
          <div><span>Outcome</span><strong>{snap.outcome ?? snap.phase}</strong></div>
          <div><span>Elapsed</span><strong>{snap.elapsedSec}s</strong></div>
        </div>
        <div className="adaptive-chart">
          {wavePath ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={wavePath} fill="none" stroke="var(--teal-light)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          ) : (
            <p className="muted">Recovery graph appears after you start a session.</p>
          )}
        </div>
      </section>

      <div className="adaptive-controls">
        {snap.phase === 'idle' && (
          <button type="button" className="btn btn-primary" disabled={!consent || (!connected && !simulate)} onClick={start}>
            Start adaptive session
          </button>
        )}
        {snap.phase === 'playing' && (
          <>
            <button type="button" className="btn btn-ghost" onClick={pause}>Pause</button>
            <button type="button" className="btn btn-ghost" onClick={regenerate}>Regenerate music</button>
            <button type="button" className="btn btn-primary" onClick={stop}>Stop</button>
          </>
        )}
        {snap.phase === 'paused' && (
          <>
            <button type="button" className="btn btn-primary" onClick={resume}>Resume</button>
            <button type="button" className="btn btn-ghost" onClick={stop}>Stop</button>
          </>
        )}
        {snap.phase === 'baseline' && <p className="muted">Recording pre-music EEG… sit still.</p>}
        {snap.phase === 'done' && (
          <button type="button" className="btn btn-ghost" onClick={reset}>New session</button>
        )}
      </div>

      <label className="adaptive-check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        I consent to storing this session’s EEG-derived scores and generated-music parameters for research/history.
      </label>

      {snap.phase === 'done' && (
        <section className="adaptive-card">
          <h2>Session feedback</h2>
          <label>Did the music help you feel calmer?
            <select value={feedback.feltCalmer} onChange={(e) => setFeedback({ ...feedback, feltCalmer: e.target.value })}>
              <option value="">Select…</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label>Did you like the music?
            <select value={feedback.liked} onChange={(e) => setFeedback({ ...feedback, liked: e.target.value })}>
              <option value="">Select…</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label>Was the music too slow or too fast?
            <select value={feedback.tempo} onChange={(e) => setFeedback({ ...feedback, tempo: e.target.value })}>
              <option value="">Select…</option>
              <option value="too_slow">Too slow</option>
              <option value="ok">About right</option>
              <option value="too_fast">Too fast</option>
            </select>
          </label>
          <label>Preferred instrument
            <input value={feedback.instrument} onChange={(e) => setFeedback({ ...feedback, instrument: e.target.value })} placeholder="e.g. soft piano" />
          </label>
          <label>Rating (1–5)
            <input type="number" min={1} max={5} value={feedback.rating} onChange={(e) => setFeedback({ ...feedback, rating: Number(e.target.value) })} />
          </label>
          <label>Notes
            <textarea rows={3} value={feedback.notes} onChange={(e) => setFeedback({ ...feedback, notes: e.target.value })} />
          </label>
          <button type="button" className="btn btn-teal" onClick={handleSave} disabled={saved}>
            {saved ? 'Session saved' : 'Save session'}
          </button>
        </section>
      )}

      <p className="adaptive-disclaimer">
        NeuroCalm estimates wellness-related stress patterns from EEG signals. Results may be affected by movement,
        poor electrode contact, device quality and individual differences. It does not diagnose or treat any medical condition.
        {' '}<Link to="/about">About the stress score</Link>
      </p>
    </div>
  )
}
