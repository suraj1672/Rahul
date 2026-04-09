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

  return (
    <div className="baseline-page">
      <div className="baseline-card">
        <h1>Baseline test</h1>
        <p className="baseline-intro">
          A short 60-second calibration — 30 s eyes open, then 30 s eyes closed.
          This gives us your resting brain-wave signature.
        </p>

        <div className="baseline-phases">
          <div className="baseline-phase-card">
            <p className="baseline-phase-card-title">Phase 1</p>
            <p>Eyes open<br /><strong>30 s</strong></p>
          </div>
          <div className="baseline-phase-card">
            <p className="baseline-phase-card-title">Phase 2</p>
            <p>Eyes closed<br /><strong>30 s</strong> · ring at end</p>
          </div>
        </div>

        {phase === 'idle' && (
          <>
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
            <button type="button" className="btn btn-primary" onClick={startBaseline}>
              Start baseline test
            </button>
          </>
        )}

        {(phase === 'eyes-open' || phase === 'eyes-closed') && (
          <div className="baseline-running">
            <p className="baseline-running-phase">
              {phase === 'eyes-open'
                ? 'Keep your eyes open and stay still.'
                : 'Close your eyes and breathe slowly.'}
            </p>
            <p className="baseline-timer">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
            </p>
            {liveEeg && <span className="baseline-signal">Signal received</span>}
          </div>
        )}

        {phase === 'done' && (
          <div className="baseline-done">
            <span className="baseline-done-icon">✓</span>
            <p>Baseline complete. You can open your eyes.</p>
            <button type="button" className="btn btn-primary" onClick={finishBaseline}>
              Go to test dashboard →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
