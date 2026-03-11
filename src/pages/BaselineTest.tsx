import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import './BaselineTest.css'

type Phase = 'idle' | 'eyes-open' | 'eyes-closed' | 'done'

const EYES_OPEN_SEC = 30
const EYES_CLOSED_SEC = 30

// Simple ring tone using Web Audio (beep)
function playRing() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 800
    osc.type = 'sine'
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.5)
    // Second beep
    setTimeout(() => {
      const osc2 = ctx.createOscillator()
      const g2 = ctx.createGain()
      osc2.connect(g2)
      g2.connect(ctx.destination)
      osc2.frequency.value = 800
      osc2.type = 'sine'
      g2.gain.setValueAtTime(0.3, ctx.currentTime)
      g2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
      osc2.start(ctx.currentTime)
      osc2.stop(ctx.currentTime + 0.5)
    }, 400)
  } catch {
    // Fallback: optional audio file could be used
  }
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
        setPhase('eyes-closed')
        setCountdown(EYES_CLOSED_SEC)
      } else {
        if (!ringPlayed.current) {
          ringPlayed.current = true
          playRing()
        }
        setPhase('done')
      }
      return
    }
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [phase, countdown])

  const startBaseline = () => {
    setPhase('eyes-open')
    setCountdown(EYES_OPEN_SEC)
    ringPlayed.current = false
  }

  const finishBaseline = () => {
    setBaselineDone(true)
    navigate('/dashboard')
  }

  return (
    <div className="baseline-page">
      <div className="baseline-card">
        <h1>Baseline test</h1>
        <p className="baseline-intro">
          We’ll record a short baseline: first with your eyes open, then with your eyes closed. This helps us understand your normal brain activity.
        </p>

        {phase === 'idle' && (
          <>
            <p className="baseline-instruction">Make sure your device is connected and you’re in a quiet place. When you’re ready, click Start.</p>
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
            <p className="baseline-phase">
              {phase === 'eyes-open' ? 'Keep your eyes open.' : 'Close your eyes and stay relaxed.'}
            </p>
            <p className="baseline-timer">{countdown}s</p>
            {liveEeg && (
              <p className="baseline-signal muted">Receiving signal</p>
            )}
          </div>
        )}

        {phase === 'done' && (
          <div className="baseline-done">
            <p>Baseline recording complete.</p>
            <button type="button" className="btn btn-primary" onClick={finishBaseline}>
              Continue to test dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
