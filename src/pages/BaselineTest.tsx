import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import './BaselineTest.css'

type Phase = 'idle' | 'eyes-open' | 'eyes-closed' | 'done'

const EYES_OPEN_SEC   = 30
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

export default function BaselineTest() {
  const { setBaselineDone } = useUser()
  const navigate = useNavigate()
  const { devices } = useDevices()
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const [manualId, setManualId] = useState('')
  const activeId = deviceId || (manualId.trim() || '')
  const { data: liveEeg } = useEegLive(activeId || null)

  const [phase, setPhase] = useState<Phase>('idle')
  const [countdown, setCountdown] = useState(0)
  const ringPlayed = useRef(false)

  useEffect(() => {
    if (phase !== 'eyes-open' && phase !== 'eyes-closed') return
    if (countdown <= 0) {
      if (phase === 'eyes-open') {
        setPhase('eyes-closed'); setCountdown(EYES_CLOSED_SEC)
      } else {
        if (!ringPlayed.current) { ringPlayed.current = true; playRing() }
        setPhase('done')
      }
      return
    }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [phase, countdown])

  const startBaseline = () => {
    setPhase('eyes-open'); setCountdown(EYES_OPEN_SEC); ringPlayed.current = false
  }

  const finishBaseline = () => {
    setBaselineDone(true); navigate('/dashboard')
  }

  const phaseTotal = phase === 'eyes-open' ? EYES_OPEN_SEC : phase === 'eyes-closed' ? EYES_CLOSED_SEC : 0
  const phaseProgress = phaseTotal > 0 ? ((phaseTotal - countdown) / phaseTotal) * 100 : 0

  // SVG ring math
  const RADIUS = 88
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS
  const dashOffset = CIRCUMFERENCE * (1 - phaseProgress / 100)

  return (
    <div className="baseline-page">
      <div className="baseline-card">
        <div className="baseline-card-header">
          <span className="baseline-badge">Calibration</span>
          <h1>Baseline test</h1>
          <p className="baseline-intro">
            A short 60-second calibration — 30 seconds eyes open, then 30 seconds eyes closed.
            This gives us your resting brain-wave signature.
          </p>
        </div>

        <div className="baseline-phases stagger">
          <div className={`baseline-phase-card ${phase === 'eyes-open' ? 'active' : ''} ${phase === 'eyes-closed' || phase === 'done' ? 'done' : ''}`}>
            <p className="baseline-phase-card-title">Phase 1</p>
            <p className="baseline-phase-name">👁 Eyes open</p>
            <p className="baseline-phase-dur"><strong>30 s</strong></p>
          </div>
          <div className={`baseline-phase-card ${phase === 'eyes-closed' ? 'active' : ''} ${phase === 'done' ? 'done' : ''}`}>
            <p className="baseline-phase-card-title">Phase 2</p>
            <p className="baseline-phase-name">😌 Eyes closed</p>
            <p className="baseline-phase-dur"><strong>30 s</strong> · ring at end</p>
          </div>
        </div>

        {phase === 'idle' && (
          <div className="baseline-idle fade-in-up">
            <p className="baseline-instruction">
              Find a quiet spot, sit comfortably, and put your headband on. Select your device below, then press Start.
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
            <button type="button" className="btn btn-primary baseline-start-btn" onClick={startBaseline}>
              ▶ Start baseline test
            </button>
          </div>
        )}

        {(phase === 'eyes-open' || phase === 'eyes-closed') && (
          <div className="baseline-running fade-in">
            <p className="baseline-running-phase">
              {phase === 'eyes-open'
                ? 'Keep your eyes open and stay still.'
                : 'Close your eyes and breathe slowly.'}
            </p>

            <div className="baseline-timer-wrap">
              <svg width="220" height="220" viewBox="0 0 200 200" className="baseline-timer-ring">
                <defs>
                  <linearGradient id="baselineRingGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%"  stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
                <circle cx="100" cy="100" r={RADIUS}
                  stroke="rgba(56,189,248,0.12)" strokeWidth="6" fill="none" />
                <circle cx="100" cy="100" r={RADIUS}
                  stroke="url(#baselineRingGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 100 100)"
                  style={{ transition: 'stroke-dashoffset 1s linear' }}
                />
              </svg>
              <div className="baseline-timer-inner">
                <p className="baseline-timer">
                  {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
                </p>
                <p className="baseline-timer-label">{phase === 'eyes-open' ? 'Phase 1 / 2' : 'Phase 2 / 2'}</p>
              </div>
            </div>

            {liveEeg && <span className="baseline-signal">Signal received</span>}
          </div>
        )}

        {phase === 'done' && (
          <div className="baseline-done scale-in">
            <span className="baseline-done-icon">✓</span>
            <p className="baseline-done-msg">Baseline complete. You can open your eyes.</p>
            <p className="baseline-done-sub">We've captured your resting signature — ready for your first test.</p>
            <button type="button" className="btn btn-primary baseline-start-btn" onClick={finishBaseline}>
              Go to test dashboard →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
