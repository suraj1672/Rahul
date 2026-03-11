import { useState, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { saveSession, type SessionReading } from '@/hooks/useEegSessions'
import { GENERAL_TESTS } from '@/lib/constants'
import type { GeneralTestId } from '@/lib/constants'
import { getStressLevel, getStressLevelFromIndex, type StressLevel } from '@/lib/stress'
import './TestRun.css'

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
    //
  }
}

const DEVICE_INSTRUCTIONS = [
  'Ensure your EEG headband is powered on and streaming data to Firebase (via your ESP32).',
  'Place the headband comfortably on your forehead as per the manufacturer’s instructions.',
  'Keep this browser tab active so we can record your brain activity during the test.',
]

const TEST_INSTRUCTIONS: Record<
  GeneralTestId,
  {
    title: string
    bullets: string[]
    runningText: string
    eyesClosedHint?: string
  }
> = {
  resting: {
    title: 'Resting Test – quiet wakefulness',
    bullets: [
      'Sit upright in a comfortable position with your feet on the floor.',
      'Keep your eyes open and look at a fixed point on the screen or wall.',
      'Try not to speak, move, or engage with your phone during the test.',
      'Simply “do nothing” and let thoughts pass without following them.',
    ],
    runningText: 'Sit quietly with eyes open and try not to move.',
  },
  relaxation: {
    title: 'Relaxation Test – guided breathing',
    bullets: [
      'Sit or lie down in a comfortable position.',
      'When the timer starts, gently close your eyes.',
      'Inhale through your nose for 4 seconds, hold for 2 seconds, exhale slowly for 6 seconds.',
      'Repeat this 4–2–6 breathing pattern until the timer ends.',
    ],
    runningText: 'Eyes closed — follow the slow 4–2–6 breathing pattern.',
    eyesClosedHint: 'Keep your eyes closed for the full 60 seconds. You’ll hear a short sound when the test is over.',
  },
  cognitive: {
    title: 'Cognitive Test – mental arithmetic',
    bullets: [
      'Before you start, choose any three‑digit number (for example 527).',
      'When the timer starts, keep your eyes open and focus on a point on the screen.',
      'Continuously subtract 7 from your number in your head (527, 520, 513, 506, …).',
      'If you lose track, quickly pick a new three‑digit number and continue subtracting.',
    ],
    runningText: 'Keep doing the mental subtraction task without stopping.',
  },
  stress: {
    title: 'Stress Test – time‑pressured mental task',
    bullets: [
      'Keep your eyes open and sit upright.',
      'Imagine you are in an exam and must answer as many questions as possible in one minute.',
      'Use the same subtraction task as the Cognitive Test, but push yourself to go as fast as you can while still being accurate.',
      'If you make a mistake, correct it and keep going without pausing.',
    ],
    runningText: 'Work as quickly as you can on the mental task, as if you are under time pressure.',
  },
  emotional: {
    title: 'Emotional Response Test – positive imagery',
    bullets: [
      'Think of a specific positive memory (for example a holiday, a celebration, or time with friends/family).',
      'When the timer starts, gently close your eyes.',
      'Replay that memory in detail: what you saw, heard, and felt in your body.',
      'If your mind drifts, calmly bring it back to the same positive scene.',
    ],
    runningText: 'Eyes closed — stay with the same positive memory the whole time.',
    eyesClosedHint: 'Keep your eyes closed and stay with the positive memory until you hear the sound.',
  },
}

export default function TestRun() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const { user } = useUser()
  const { devices } = useDevices()
  const test = GENERAL_TESTS.find((t) => t.id === (testId as GeneralTestId))
  const [step, setStep] = useState<'instructions' | 'running' | 'done'>('instructions')
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const [manualId, setManualId] = useState('')
  const activeDeviceId = deviceId || (manualId.trim() || '')
  const [countdown, setCountdown] = useState(0)
  const [readings, setReadings] = useState<SessionReading[]>([])
  const ringPlayed = useRef(false)
  const collectRef = useRef<() => void>(() => {})

  const { data: liveEeg } = useEegLive(step === 'running' ? activeDeviceId : null)

  const collectReading = () => {
    if (!liveEeg) return
    const alpha = typeof liveEeg.alpha === 'number' ? liveEeg.alpha : 0
    const beta = typeof liveEeg.beta === 'number' ? liveEeg.beta : 1
    const stressIndex = typeof liveEeg.stressIndex === 'number' ? liveEeg.stressIndex : null
    const ratio = beta > 0 ? alpha / beta : 1
    setReadings((prev) => [
      ...prev,
      {
        alpha,
        beta,
        stressIndex: stressIndex ?? ratio,
        timestamp: liveEeg.timestamp ?? Date.now(),
      },
    ])
  }

  useEffect(() => {
    collectRef.current = collectReading
  }, [liveEeg])

  useEffect(() => {
    if (step !== 'running') return
    const id = setInterval(() => collectRef.current(), 3000)
    return () => clearInterval(id)
  }, [step])

  useEffect(() => {
    if (step !== 'running' || countdown <= 0) return
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [step, countdown])

  useEffect(() => {
    if (step === 'running' && countdown === 0) {
      if (test?.eyesClosed && !ringPlayed.current) {
        ringPlayed.current = true
        playRing()
      }
      setStep('done')
    }
  }, [step, countdown, test?.eyesClosed])

  const avgStressLevel = (): StressLevel => {
    if (readings.length === 0) return 'moderate'
    const withLevel = readings.map((r) => {
      if (r.stressIndex != null && r.stressIndex >= 0 && r.stressIndex <= 1) {
        return getStressLevelFromIndex(r.stressIndex)
      }
      const a = r.alpha ?? 0
      const b = r.beta ?? 1
      return getStressLevel(a, b)
    })
    const counts = { calm: 0, moderate: 0, stress: 0 }
    withLevel.forEach((l) => { counts[l]++ })
    if (counts.stress >= counts.calm && counts.stress >= counts.moderate) return 'stress'
    if (counts.calm >= counts.moderate && counts.calm >= counts.stress) return 'calm'
    return 'moderate'
  }

  const startTest = () => {
    if (!activeDeviceId) return
    setReadings([])
    setCountdown(test?.durationSec ?? 60)
    setStep('running')
    ringPlayed.current = false
  }

  const goToResults = async () => {
    const level = avgStressLevel()
    if (user?.localId && activeDeviceId) {
      await saveSession(user.localId, activeDeviceId, testId!, readings, level)
    }
    navigate(`/test/${testId}/result`, {
      state: {
        readings,
        stressLevel: level,
        testName: test?.name,
      },
    })
  }

  if (!test) {
    return (
      <div className="test-run-page">
        <p>Test not found.</p>
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>Back to dashboard</button>
      </div>
    )
  }

  const testDetail = TEST_INSTRUCTIONS[test.id as GeneralTestId]

  return (
    <div className="test-run-page">
      <h1>{test.name}</h1>

      {step === 'instructions' && (
        <div className="test-run-instructions">
          <section>
            <h2>Connect your device</h2>
            <ol>
              {DEVICE_INSTRUCTIONS.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ol>
          </section>
          <section>
            <h2>What to do during the test</h2>
            <h3 className="test-run-subtitle">{testDetail?.title ?? test.description}</h3>
            <ul className="test-run-list">
              {(testDetail?.bullets ?? [test.description]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            {test.eyesClosed && (
              <p className="test-run-eyes">
                {testDetail?.eyesClosedHint ??
                  `Keep your eyes closed for the full ${test.durationSec} seconds. You’ll hear a short sound when the test is over.`}
              </p>
            )}
          </section>
          <div className="test-run-device">
            <label>Device</label>
            {devices.length > 0 && (
              <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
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
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={startTest} disabled={!activeDeviceId}>
            Start test ({test.durationSec}s)
          </button>
        </div>
      )}

      {step === 'running' && (
        <div className="test-run-running-layout">
          <div className="test-run-running-main">
            <p className="test-run-phase">
              {testDetail?.runningText ??
                (test.eyesClosed ? 'Eyes closed — stay relaxed.' : 'Follow the test instructions.')}
            </p>
            <p className="test-run-timer">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
            </p>
          </div>
          <aside className="test-run-running-panel">
            <h2 className="test-run-panel-title">What to keep doing</h2>
            <h3 className="test-run-subtitle">{testDetail?.title ?? test.description}</h3>
            <ul className="test-run-list">
              {(testDetail?.bullets ?? [test.description]).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            {test.eyesClosed && testDetail?.eyesClosedHint && (
              <p className="test-run-eyes">{testDetail.eyesClosedHint}</p>
            )}
          </aside>
        </div>
      )}

      {step === 'done' && (
        <div className="test-run-done">
          <p>Test complete.</p>
          <button type="button" className="btn btn-primary" onClick={goToResults}>
            See results
          </button>
        </div>
      )}
    </div>
  )
}
