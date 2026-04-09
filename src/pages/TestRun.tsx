import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { saveSession, type SessionReading } from '@/hooks/useEegSessions'
import { GENERAL_TESTS } from '@/lib/constants'
import type { GeneralTestId } from '@/lib/constants'
import type { StressLevel } from '@/lib/constants'
import { getStressLevel, getStressLevelFromIndex } from '@/lib/stress'
import './TestRun.css'

/* ─── Audio ──────────────────────────────────────────────── */
function playRing() {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const beep = (offset: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.frequency.value = 880; osc.type = 'sine'
      gain.gain.setValueAtTime(0.3, ctx.currentTime + offset)
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + offset + 0.6)
      osc.start(ctx.currentTime + offset); osc.stop(ctx.currentTime + offset + 0.6)
    }
    beep(0); beep(0.5)
  } catch { /* ignore */ }
}

/* ─── Test metadata ──────────────────────────────────────── */
type TestMeta = {
  title: string
  tagline: string
  bullets: string[]
  runningText: string
  eyesClosedHint?: string
  bannerColor: string
  bannerIcon: React.ReactNode
}

const RestingIcon = () => (
  <svg viewBox="0 0 52 52" fill="none">
    <circle cx="26" cy="26" r="22" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
    <path d="M8 26 C12 18 20 14 26 14 C32 14 40 18 44 26 C40 34 32 38 26 38 C20 38 12 34 8 26Z"
      stroke="rgba(255,255,255,0.9)" strokeWidth="2" fill="rgba(255,255,255,0.08)" />
    <circle cx="26" cy="26" r="6" fill="rgba(255,255,255,0.85)" />
    <circle cx="28" cy="24" r="2" fill="rgba(0,0,0,0.3)" />
  </svg>
)

const RelaxIcon = () => (
  <svg viewBox="0 0 52 52" fill="none">
    <circle cx="26" cy="26" r="20" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
    <path d="M12 26 Q26 10 40 26" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <path d="M14 30 Q26 38 38 30" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <circle cx="26" cy="19" r="3" fill="rgba(255,255,255,0.7)" />
  </svg>
)

const CognitionIcon = () => (
  <svg viewBox="0 0 52 52" fill="none">
    <text x="6"  y="22" fontSize="14" fill="rgba(255,255,255,0.9)" fontFamily="monospace">527</text>
    <text x="6"  y="38" fontSize="14" fill="rgba(255,255,255,0.55)" fontFamily="monospace">−7</text>
    <line x1="4" y1="41" x2="44" y2="41" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
    <text x="6"  y="54" fontSize="14" fill="rgba(255,255,255,0.8)" fontFamily="monospace">520</text>
  </svg>
)

const StressIcon = () => (
  <svg viewBox="0 0 52 52" fill="none">
    <circle cx="26" cy="26" r="22" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
    <line x1="26" y1="6" x2="26" y2="14" stroke="rgba(255,255,255,0.9)" strokeWidth="3" strokeLinecap="round" />
    <line x1="26" y1="26" x2="36" y2="18" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="26" cy="26" r="3" fill="rgba(255,255,255,0.9)" />
    <text x="14" y="48" fontSize="11" fill="rgba(255,255,255,0.7)" fontFamily="monospace">FAST!</text>
  </svg>
)

const EmotionalIcon = () => (
  <svg viewBox="0 0 52 52" fill="none">
    <path d="M26 42 L8 24 C4 18 8 10 14 10 C18 10 22 13 26 18 C30 13 34 10 38 10 C44 10 48 18 44 24Z"
      fill="rgba(255,255,255,0.3)" stroke="rgba(255,255,255,0.85)" strokeWidth="2" />
    <circle cx="26" cy="22" r="5" fill="rgba(255,255,255,0.6)" />
    <path d="M20 34 Q26 38 32 34" stroke="rgba(255,255,255,0.7)" strokeWidth="2" fill="none" strokeLinecap="round" />
  </svg>
)

const TEST_META: Record<GeneralTestId, TestMeta> = {
  resting: {
    title: 'Resting Test',
    tagline: 'Measure your baseline brain activity — eyes open, mind quiet.',
    bullets: [
      'Sit upright with your feet flat on the floor.',
      'Keep your eyes open and fix your gaze gently at the screen.',
      'Do not move, speak, or use your phone.',
      'Let thoughts pass naturally — don\'t engage with them.',
    ],
    runningText: 'Eyes open — stay still and relaxed.',
    bannerColor: 'linear-gradient(135deg, #0c2a4a 0%, #0d3d5c 100%)',
    bannerIcon: <RestingIcon />,
  },
  relaxation: {
    title: 'Relaxation Test',
    tagline: 'Guided breathing pattern: Inhale 4 s → Hold 2 s → Exhale 6 s.',
    bullets: [
      'Sit or lie in a comfortable position.',
      'When the timer starts, gently close your eyes.',
      'Follow the animated breathing circle: inhale as it expands, exhale as it shrinks.',
      'Repeat the 4–2–6 cycle until you hear the sound.',
    ],
    runningText: 'Eyes closed — follow the breathing circle.',
    eyesClosedHint: 'Keep your eyes closed until you hear the sound at the end.',
    bannerColor: 'linear-gradient(135deg, #0c3030 0%, #054040 100%)',
    bannerIcon: <RelaxIcon />,
  },
  cognitive: {
    title: 'Cognitive Test',
    tagline: 'Serial subtraction task — measures focused mental processing.',
    bullets: [
      'Pick any 3-digit number (e.g. 527). The app will set one for you.',
      'Keep your eyes open and stare at the screen.',
      'Subtract 7 continuously — tap "– 7" each time you complete one step.',
      'If you lose track, just pick up from the displayed number.',
    ],
    runningText: 'Keep subtracting — tap – 7 each step.',
    bannerColor: 'linear-gradient(135deg, #1a1a40 0%, #0e0e30 100%)',
    bannerIcon: <CognitionIcon />,
  },
  stress: {
    title: 'Stress Test',
    tagline: 'Same subtraction — but as FAST as possible under time pressure.',
    bullets: [
      'Same serial subtraction: start number set for you, subtract 7 each step.',
      'Work at maximum speed — do not pause between steps.',
      'Correct mistakes immediately and keep going.',
      'The goal is to push your cognitive limits deliberately.',
    ],
    runningText: 'GO FAST — keep tapping – 7 without pausing!',
    bannerColor: 'linear-gradient(135deg, #3d0a0a 0%, #2a0404 100%)',
    bannerIcon: <StressIcon />,
  },
  emotional: {
    title: 'Emotional Response Test',
    tagline: 'Positive imagery — recall a vivid, happy memory with full detail.',
    bullets: [
      'Think of a specific happy memory (holiday, celebration, loved ones).',
      'When the timer starts, gently close your eyes.',
      'Replay it in full detail — sights, sounds, smells, and how you felt.',
      'If your mind wanders, gently return to the same memory.',
    ],
    runningText: 'Eyes closed — stay with your positive memory.',
    eyesClosedHint: 'Keep your eyes closed and hold the memory until the sound.',
    bannerColor: 'linear-gradient(135deg, #2d1a00 0%, #3d1a10 100%)',
    bannerIcon: <EmotionalIcon />,
  },
}

/* ─── Breathing circle (relaxation / emotional) ──────────── */
type BreathPhase = 'inhale' | 'hold' | 'exhale'
const BREATH_SEQUENCE: Array<{ phase: BreathPhase; duration: number; label: string }> = [
  { phase: 'inhale', duration: 4, label: 'Inhale' },
  { phase: 'hold',   duration: 2, label: 'Hold'   },
  { phase: 'exhale', duration: 6, label: 'Exhale'  },
]

function BreathingCircle() {
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [sec, setSec] = useState(BREATH_SEQUENCE[0].duration)
  const [key, setKey] = useState(0)

  useEffect(() => {
    if (sec <= 0) {
      const next = (phaseIdx + 1) % BREATH_SEQUENCE.length
      setPhaseIdx(next)
      setSec(BREATH_SEQUENCE[next].duration)
      setKey((k) => k + 1)
      return
    }
    const t = setInterval(() => setSec((s) => s - 1), 1000)
    return () => clearInterval(t)
  }, [sec, phaseIdx])

  const current = BREATH_SEQUENCE[phaseIdx]
  return (
    <div className="breathing-wrap">
      <div className="breathing-ring">
        <div key={key} className={`breathing-ring-inner ${current.phase}`} />
        <span className="breathing-phase-sec">{sec}</span>
      </div>
      <span className="breathing-label">{current.label}</span>
      <span className="breathing-tip">4 s inhale · 2 s hold · 6 s exhale</span>
    </div>
  )
}

/* ─── Brain wave (resting) ───────────────────────────────── */
function BrainWavePulse() {
  const wave1 = 'M0,40 C20,20 30,10 50,40 C70,60 80,70 100,40 C120,10 130,20 160,40 C180,60 190,50 240,40'
  const wave2 = 'M0,40 C15,55 35,60 55,40 C75,20 85,15 110,40 C130,55 145,60 160,40 C175,20 210,30 240,40'
  return (
    <div className="brainwave-wrap">
      <svg viewBox="0 0 240 80" className="brainwave-svg">
        <path d={wave2} className="brainwave-path-2" />
        <path d={wave1} className="brainwave-path" />
      </svg>
      <span className="brainwave-label">Recording resting EEG…</span>
    </div>
  )
}

/* ─── Subtraction task (cognitive / stress) ──────────────── */
function SubtractionTask({ isStress }: { isStress: boolean }) {
  const startNum = useRef(Math.floor(Math.random() * 400) + 300)
  const [chain, setChain] = useState([startNum.current])

  const handleMinus = useCallback(() => {
    setChain((prev) => [...prev, prev[prev.length - 1] - 7])
  }, [])

  const current = chain[chain.length - 1]

  return (
    <div className="subtraction-wrap">
      <div className="subtraction-current">{current}</div>
      <div className="subtraction-minus">
        <span>current</span>
        <span>–</span>
        <span>7</span>
        <span>= ?</span>
      </div>
      <button type="button" className="subtraction-btn" onClick={handleMinus}>
        – 7 &nbsp;→&nbsp; {current - 7}
      </button>
      {chain.length > 1 && (
        <div className="subtraction-chain">
          {chain.slice(-8).map((n, i) => (
            <span key={i} className="subtraction-chain-num">{n}</span>
          ))}
        </div>
      )}
      <span className="subtraction-count">{chain.length - 1} steps completed</span>
      {isStress && (
        <div className="stress-urgency">
          <span className="stress-urgency-label">Go faster!</span>
          <div className="stress-urgency-bar">
            <div className="stress-urgency-fill" />
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Emotional orb (emotional) ─────────────────────────── */
function EmotionalOrb() {
  const quotes = [
    'Hold your happy memory…',
    'Feel every detail…',
    'Sounds, sights, feelings…',
    'Stay with it…',
  ]
  const [idx, setIdx] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % quotes.length), 4000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="emotional-wrap">
      <div className="emotional-orb">🧡</div>
      <span className="emotional-label">{quotes[idx]}</span>
    </div>
  )
}

/* ─── RunningVisual selector ─────────────────────────────── */
function RunningVisual({ testId }: { testId: GeneralTestId }) {
  switch (testId) {
    case 'relaxation': return <BreathingCircle />
    case 'emotional':  return <EmotionalOrb />
    case 'cognitive':  return <SubtractionTask isStress={false} />
    case 'stress':     return <SubtractionTask isStress={true} />
    case 'resting':
    default:           return <BrainWavePulse />
  }
}

/* ═══════════════════════════════════════════════════════════ */
/* ─── Main component ─────────────────────────────────────── */
/* ═══════════════════════════════════════════════════════════ */
export default function TestRun() {
  const { testId } = useParams<{ testId: string }>()
  const navigate   = useNavigate()
  const { user }   = useUser()
  const { devices }= useDevices()
  const test       = GENERAL_TESTS.find((t) => t.id === (testId as GeneralTestId))

  const [step,      setStep]      = useState<'instructions' | 'running' | 'done'>('instructions')
  const [deviceId,  setDeviceId]  = useState(devices[0]?.id ?? '')
  const [manualId,  setManualId]  = useState('')
  const [countdown, setCountdown] = useState(0)
  const [readings,  setReadings]  = useState<SessionReading[]>([])

  const activeDeviceId = deviceId || (manualId.trim() || '')
  const ringPlayed     = useRef(false)
  const collectRef     = useRef<() => void>(() => {})

  const { data: liveEeg } = useEegLive(step === 'running' ? activeDeviceId : null)

  const collectReading = () => {
    if (!liveEeg) return
    const bands = (liveEeg as Record<string, unknown>).bands as Record<string, number> | undefined
    const alpha = bands?.alpha ?? (typeof liveEeg.alpha === 'number' ? liveEeg.alpha : 0)
    const beta  = bands?.beta  ?? (typeof liveEeg.beta  === 'number' ? liveEeg.beta  : 1)
    const si    = typeof liveEeg.stressIndex === 'number' ? liveEeg.stressIndex : null
    setReadings((prev) => [
      ...prev,
      { alpha, beta, stressIndex: si ?? (beta > 0 ? alpha / beta : 1), timestamp: liveEeg.timestamp ?? Date.now() },
    ])
  }

  useEffect(() => { collectRef.current = collectReading }, [liveEeg])

  useEffect(() => {
    if (step !== 'running') return
    const id = setInterval(() => collectRef.current(), 2000)
    return () => clearInterval(id)
  }, [step])

  useEffect(() => {
    if (step !== 'running' || countdown <= 0) return
    const t = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(t)
  }, [step, countdown])

  useEffect(() => {
    if (step === 'running' && countdown === 0) {
      if (test?.eyesClosed && !ringPlayed.current) { ringPlayed.current = true; playRing() }
      setStep('done')
    }
  }, [step, countdown, test?.eyesClosed])

  const avgStressLevel = (): StressLevel => {
    if (readings.length === 0) return 'moderate'
    const withLevel = readings.map((r) => {
      if (r.stressIndex != null && r.stressIndex >= 0 && r.stressIndex <= 1)
        return getStressLevelFromIndex(r.stressIndex)
      return getStressLevel(r.alpha ?? 0, r.beta ?? 1)
    })
    const counts = { calm: 0, moderate: 0, stress: 0 }
    withLevel.forEach((l) => { counts[l]++ })
    if (counts.stress >= counts.calm && counts.stress >= counts.moderate) return 'stress'
    if (counts.calm >= counts.moderate && counts.calm >= counts.stress) return 'calm'
    return 'moderate'
  }

  const startTest = () => {
    if (!activeDeviceId) return
    setReadings([]); setCountdown(test?.durationSec ?? 60)
    setStep('running'); ringPlayed.current = false
  }

  const goToResults = async () => {
    const level = avgStressLevel()
    if (user?.localId && activeDeviceId)
      await saveSession(user.localId, activeDeviceId, testId!, readings, level)
    navigate(`/test/${testId}/result`, {
      state: { readings, stressLevel: level, testName: test?.name },
    })
  }

  if (!test) {
    return (
      <div className="test-run-page">
        <p className="muted">Test not found.</p>
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          ← Back to dashboard
        </button>
      </div>
    )
  }

  const meta = TEST_META[test.id as GeneralTestId]

  return (
    <div className="test-run-page">
      <h1>{test.name}</h1>

      {/* ══ INSTRUCTIONS ═══════════════════════════════════ */}
      {step === 'instructions' && (
        <>
          {/* Illustrated banner */}
          <div className="test-banner" style={{ background: meta.bannerColor }}>
            <div className="test-banner-icon">{meta.bannerIcon}</div>
            <div className="test-banner-text">
              <h2>{meta.title}</h2>
              <p>{meta.tagline}</p>
            </div>
          </div>

          <div className="test-run-instructions">
            {/* Setup checklist */}
            <div className="test-run-instr-box">
              <h2>Before you start</h2>
              <ol>
                <li>Put your EEG headband on and ensure it's snug on your forehead.</li>
                <li>Confirm your ESP32 is powered and streaming to Firebase.</li>
                <li>Keep this browser tab active throughout the test.</li>
                <li>Find a quiet, comfortable spot with minimal distractions.</li>
              </ol>
            </div>

            {/* Task instructions */}
            <div className="test-run-instr-box">
              <h2>What to do</h2>
              <ul className="test-run-list">
                {meta.bullets.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
              {test.eyesClosed && meta.eyesClosedHint && (
                <p className="test-run-eyes">👁 {meta.eyesClosedHint}</p>
              )}
            </div>
          </div>

          {/* Device picker */}
          <div className="test-run-device-row">
            <label>Device:</label>
            {devices.length > 0 && (
              <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)}>
                {devices.map((d) => (
                  <option key={d.id} value={d.id}>{d.id}</option>
                ))}
              </select>
            )}
            <input
              type="text"
              placeholder="Or type ID (e.g. 1)"
              value={manualId}
              onChange={(e) => setManualId(e.target.value)}
            />
          </div>

          <div className="test-run-start-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={startTest}
              disabled={!activeDeviceId}
            >
              ▶ Start {test.durationSec}s test
            </button>
            {!activeDeviceId && <span className="muted">Select a device first</span>}
          </div>
        </>
      )}

      {/* ══ RUNNING ════════════════════════════════════════ */}
      {step === 'running' && (
        <div className="test-run-running-layout">
          {/* Main visual + timer */}
          <div className="test-run-running-main">
            <p className="test-run-phase">{meta.runningText}</p>
            <p className="test-run-timer">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
            </p>
            <RunningVisual testId={test.id as GeneralTestId} />
          </div>

          {/* Side reminder panel */}
          <aside className="test-run-running-panel">
            <p className="test-run-panel-title">Reminder</p>
            <ul className="test-run-list">
              {meta.bullets.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
            {test.eyesClosed && meta.eyesClosedHint && (
              <p className="test-run-eyes" style={{ marginTop: '0.75rem' }}>
                👁 {meta.eyesClosedHint}
              </p>
            )}
          </aside>
        </div>
      )}

      {/* ══ DONE ═══════════════════════════════════════════ */}
      {step === 'done' && (
        <div className="test-run-done">
          <span className="test-run-done-icon">
            {test.eyesClosed ? '👁' : '✓'}
          </span>
          <p>
            {test.eyesClosed
              ? 'Test complete — you can open your eyes now.'
              : 'Test complete — well done!'}
          </p>
          <button type="button" className="btn btn-primary" onClick={goToResults}>
            See results →
          </button>
        </div>
      )}
    </div>
  )
}
