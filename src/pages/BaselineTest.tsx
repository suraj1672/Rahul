import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive, extractBands } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import { stressScoreFromBands } from '@/lib/stress'
import './BaselineTest.css'

type Phase = 'idle' | 'eyes-open' | 'eyes-closed' | 'done'

const EYES_OPEN_SEC = 30
const EYES_CLOSED_SEC = 30

function playRing() {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const beep = (offset: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.value = 800; osc.type = 'sine'
      gain.gain.setValueAtTime(0.3, ctx.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + offset + 0.5)
      osc.start(ctx.currentTime + offset); osc.stop(ctx.currentTime + offset + 0.5)
    }
    beep(0); beep(0.5)
  } catch { /* ignore */ }
}

type Sample = { alpha: number; beta: number; theta: number }

export default function BaselineTest() {
  const { saveBaseline, selectedDeviceId, setSelectedDeviceId } = useUser()
  const navigate = useNavigate()
  const { devices } = useDevices()
  const [deviceId, setDeviceId] = useState(selectedDeviceId || devices[0]?.id || '')
  const [manualId, setManualId] = useState('')
  const activeId = deviceId || manualId.trim()
  const { data: liveEeg, hasSignal } = useEegLive(activeId || null)

  const [phase, setPhase] = useState<Phase>('idle')
  const [countdown, setCountdown] = useState(0)
  const [result, setResult] = useState<{
    alpha: number; beta: number; theta: number; betaAlphaRatio: number; stressScore: number
  } | null>(null)
  const ringPlayed = useRef(false)
  const samples = useRef<Sample[]>([])

  useEffect(() => {
    if (phase !== 'eyes-open' && phase !== 'eyes-closed') return
    if (!liveEeg) return
    const bands = extractBands(liveEeg)
    const alpha = bands.alpha ?? (typeof liveEeg.alpha === 'number' ? liveEeg.alpha : 0)
    const beta = bands.beta ?? (typeof liveEeg.beta === 'number' ? liveEeg.beta : 0)
    const theta = bands.theta ?? (typeof liveEeg.theta === 'number' ? liveEeg.theta : 0)
    samples.current.push({ alpha, beta, theta })
  }, [liveEeg, phase])

  useEffect(() => {
    if (phase !== 'eyes-open' && phase !== 'eyes-closed') return
    if (countdown <= 0) {
      if (phase === 'eyes-open') {
        setPhase('eyes-closed'); setCountdown(EYES_CLOSED_SEC)
      } else {
        if (!ringPlayed.current) { ringPlayed.current = true; playRing() }
        const list = samples.current
        const n = list.length || 1
        const avg = list.reduce(
          (acc, s) => ({ alpha: acc.alpha + s.alpha, beta: acc.beta + s.beta, theta: acc.theta + s.theta }),
          { alpha: 0, beta: 0, theta: 0 }
        )
        const alpha = avg.alpha / n
        const beta = avg.beta / n
        const theta = avg.theta / n
        const betaAlphaRatio = alpha > 0 ? beta / alpha : 0
        const stressScore = stressScoreFromBands(alpha, beta)
        setResult({ alpha, beta, theta, betaAlphaRatio, stressScore })
        setPhase('done')
      }
      return
    }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [phase, countdown])

  const startBaseline = () => {
    if (activeId) setSelectedDeviceId(activeId)
    samples.current = []
    setResult(null)
    setPhase('eyes-open')
    setCountdown(EYES_OPEN_SEC)
    ringPlayed.current = false
  }

  const finishBaseline = () => {
    if (result) {
      saveBaseline({
        alpha: result.alpha,
        beta: result.beta,
        theta: result.theta,
        betaAlphaRatio: result.betaAlphaRatio,
        stressScore: result.stressScore,
        savedAt: Date.now(),
      })
    }
    navigate('/dashboard')
  }

  return (
    <div className="baseline-page">
      <div className="baseline-card">
        <h1>Initial Calibration (Baseline)</h1>
        <p className="baseline-intro">
          30 s eyes open, then 30 s eyes closed. We calculate baseline alpha, beta, theta, and beta/alpha ratio for future comparisons.
        </p>

        <div className="baseline-phases">
          <div className="baseline-phase-card">
            <p className="baseline-phase-card-title">Phase 1</p>
            <p>Eyes Open<br /><strong>30 s</strong></p>
          </div>
          <div className="baseline-phase-card">
            <p className="baseline-phase-card-title">Phase 2</p>
            <p>Eyes Closed<br /><strong>30 s</strong> · ring at end</p>
          </div>
        </div>

        {phase === 'idle' && (
          <>
            <p className="baseline-instruction">
              Sit comfortably with your headband on. Select your device, then press Start.
            </p>
            {devices.length > 0 && (
              <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)} className="baseline-select">
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>{d.name ?? d.id}</option>
                ))}
              </select>
            )}
            <input
              type="text"
              placeholder="Or type device ID"
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
              className="baseline-manual-id"
            />
            <button type="button" className="btn btn-primary" onClick={startBaseline} disabled={!activeId}>
              Start baseline test
            </button>
          </>
        )}

        {(phase === 'eyes-open' || phase === 'eyes-closed') && (
          <div className="baseline-running">
            <p className="baseline-running-phase">
              {phase === 'eyes-open'
                ? 'Eyes Open — stay still and look gently ahead.'
                : 'Eyes Closed — breathe slowly and stay still.'}
            </p>
            <p className="baseline-timer">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
            </p>
            {hasSignal && <span className="baseline-signal">Signal received · sampling baseline</span>}
          </div>
        )}

        {phase === 'done' && result && (
          <div className="baseline-done">
            <span className="baseline-done-icon">✓</span>
            <p>Baseline complete. Values saved for future comparisons.</p>
            <div className="baseline-metrics">
              <div><span>Baseline alpha</span><strong>{result.alpha.toFixed(3)}</strong></div>
              <div><span>Baseline beta</span><strong>{result.beta.toFixed(3)}</strong></div>
              <div><span>Baseline theta</span><strong>{result.theta.toFixed(3)}</strong></div>
              <div><span>Beta / alpha</span><strong>{result.betaAlphaRatio.toFixed(3)}</strong></div>
              <div><span>Baseline stress</span><strong>{result.stressScore}</strong></div>
            </div>
            <button type="button" className="btn btn-primary" onClick={finishBaseline}>
              Go to dashboard →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
