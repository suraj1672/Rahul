import { useState, useRef, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive, extractBands } from '@/hooks/useEegLive'
import { saveSession, type SessionReading } from '@/hooks/useEegSessions'
import { SONGS_BY_STRESS, getTestById, resolveTestId } from '@/lib/constants'
import type { GeneralTestId, StressLevel } from '@/lib/constants'
import {
  getStressLevel,
  getStressLevelFromIndex,
  stressScoreFromIndex,
  getDominantBrainState,
  confidenceFromSampleCount,
} from '@/lib/stress'
import './TestRun.css'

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

type BreathPhase = 'inhale' | 'hold' | 'exhale'
const BREATH_SEQUENCE: Array<{ phase: BreathPhase; duration: number; label: string }> = [
  { phase: 'inhale', duration: 4, label: 'Inhale' },
  { phase: 'hold', duration: 2, label: 'Hold' },
  { phase: 'exhale', duration: 6, label: 'Exhale' },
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
        <span>current</span><span>–</span><span>7</span><span>= ?</span>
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
          <div className="stress-urgency-bar"><div className="stress-urgency-fill" /></div>
        </div>
      )}
    </div>
  )
}

const STROOP_COLORS = [
  { name: 'RED', hex: '#f43f5e' },
  { name: 'BLUE', hex: '#38bdf8' },
  { name: 'GREEN', hex: '#22c55e' },
  { name: 'YELLOW', hex: '#f59e0b' },
]

function StroopTask() {
  const makeTrial = () => {
    const word = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)]
    let ink = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)]
    while (ink.name === word.name) ink = STROOP_COLORS[Math.floor(Math.random() * STROOP_COLORS.length)]
    return { word: word.name, ink }
  }
  const [trial, setTrial] = useState(makeTrial)
  const [score, setScore] = useState({ correct: 0, total: 0 })

  const answer = (colorName: string) => {
    setScore((s) => ({
      correct: s.correct + (colorName === trial.ink.name ? 1 : 0),
      total: s.total + 1,
    }))
    setTrial(makeTrial())
  }

  return (
    <div className="stroop-wrap">
      <p className="stroop-prompt">Tap the ink colour — not the word</p>
      <div className="stroop-word" style={{ color: trial.ink.hex }}>{trial.word}</div>
      <div className="stroop-buttons">
        {STROOP_COLORS.map((c) => (
          <button
            key={c.name}
            type="button"
            className="stroop-btn"
            style={{ borderColor: c.hex, color: c.hex }}
            onClick={() => answer(c.name)}
          >
            {c.name}
          </button>
        ))}
      </div>
      <span className="subtraction-count">{score.correct}/{score.total} correct</span>
    </div>
  )
}

const MEMORY_ITEMS = ['Apple', 'River', 'Lamp', 'Cloud', 'Stone', 'Tiger', 'Piano', 'Bridge']

function MemoryTask() {
  const sequence = useRef(
    [...MEMORY_ITEMS].sort(() => Math.random() - 0.5).slice(0, 5)
  ).current
  const [phase, setPhase] = useState<'encode' | 'recall'>('encode')
  const [showIdx, setShowIdx] = useState(0)
  const [answers, setAnswers] = useState('')
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    if (phase !== 'encode') return
    if (showIdx >= sequence.length) {
      const t = setTimeout(() => setPhase('recall'), 800)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setShowIdx((i) => i + 1), 1200)
    return () => clearTimeout(t)
  }, [phase, showIdx, sequence.length])

  const check = () => {
    const given = answers.split(/[\s,]+/).map((s) => s.trim().toLowerCase()).filter(Boolean)
    const target = sequence.map((s) => s.toLowerCase())
    const hits = target.filter((t) => given.includes(t)).length
    setResult(`${hits}/${target.length} recalled`)
  }

  return (
    <div className="memory-wrap">
      {phase === 'encode' && (
        <>
          <p className="stroop-prompt">Memorise this sequence</p>
          <div className="memory-item">
            {showIdx < sequence.length ? sequence[showIdx] : '…'}
          </div>
          <span className="subtraction-count">{Math.min(showIdx + 1, sequence.length)}/{sequence.length}</span>
        </>
      )}
      {phase === 'recall' && (
        <>
          <p className="stroop-prompt">Type the items you remember (comma or space separated)</p>
          <input
            type="text"
            className="memory-input"
            value={answers}
            onChange={(e) => setAnswers(e.target.value)}
            placeholder="e.g. Apple River Lamp"
          />
          <button type="button" className="btn btn-primary" onClick={check}>Check recall</button>
          {result && <span className="subtraction-count">{result}</span>}
        </>
      )}
    </div>
  )
}

function RunningVisual({ testId }: { testId: GeneralTestId }) {
  switch (testId) {
    case 'recovery': return <BreathingCircle />
    case 'memory': return <MemoryTask />
    case 'stroop': return <StroopTask />
    case 'arithmetic': return <SubtractionTask isStress={false} />
    case 'timed': return <SubtractionTask isStress={true} />
    case 'resting':
    default: return <BrainWavePulse />
  }
}

export default function TestRun() {
  const { testId } = useParams<{ testId: string }>()
  const navigate = useNavigate()
  const { user, selectedDeviceId, setSelectedDeviceId, baseline } = useUser()
  const { devices } = useDevices()
  const resolvedId = resolveTestId(testId ?? '')
  const test = resolvedId ? getTestById(resolvedId) : undefined

  const [step, setStep] = useState<'instructions' | 'running' | 'done'>('instructions')
  const [deviceId, setDeviceId] = useState(selectedDeviceId || devices[0]?.id || '')
  const [manualId, setManualId] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [readings, setReadings] = useState<SessionReading[]>([])

  const activeDeviceId = deviceId || manualId.trim()
  const ringPlayed = useRef(false)
  const collectRef = useRef<() => void>(() => {})

  const { data: liveEeg } = useEegLive(step === 'running' ? activeDeviceId : null)

  const collectReading = () => {
    if (!liveEeg) return
    const bands = extractBands(liveEeg)
    const alpha = bands.alpha ?? (typeof liveEeg.alpha === 'number' ? liveEeg.alpha : 0)
    const beta = bands.beta ?? (typeof liveEeg.beta === 'number' ? liveEeg.beta : 1)
    const theta = bands.theta ?? (typeof liveEeg.theta === 'number' ? liveEeg.theta : undefined)
    const delta = bands.delta
    const gamma = bands.gamma
    const si = typeof liveEeg.stressIndex === 'number' ? liveEeg.stressIndex : null
    setReadings((prev) => [
      ...prev,
      {
        alpha, beta, theta, delta, gamma,
        stressIndex: si ?? (beta > 0 ? alpha / (alpha + beta + 0.001) : 1),
        dominantHz: typeof liveEeg.dominantHz === 'number' ? liveEeg.dominantHz : undefined,
        timestamp: typeof liveEeg.ts === 'number'
          ? (liveEeg.ts < 1e12 ? Date.now() : liveEeg.ts)
          : Date.now(),
      },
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
    setSelectedDeviceId(activeDeviceId)
    setReadings([])
    setCountdown(test?.durationSec ?? 60)
    setStep('running')
    ringPlayed.current = false
  }

  const goToResults = async () => {
    const level = avgStressLevel()
    const avgSi = readings.length
      ? readings.reduce((s, r) => s + (r.stressIndex ?? 0), 0) / readings.length
      : 0.5
    const stressScore = stressScoreFromIndex(avgSi)
    const lastBands = readings[readings.length - 1]
    const brainState = getDominantBrainState({
      delta: lastBands?.delta,
      theta: lastBands?.theta,
      alpha: lastBands?.alpha,
      beta: lastBands?.beta,
      gamma: lastBands?.gamma,
    })
    const music = SONGS_BY_STRESS[level].map((s) => s.name)
    if (user?.localId && activeDeviceId)
      await saveSession(user.localId, activeDeviceId, resolvedId!, readings, level, {
        durationSec: test?.durationSec,
        stressScore,
        brainState,
        recommendedMusic: music,
      })
    navigate(`/test/${resolvedId}/result`, {
      state: {
        readings,
        stressLevel: level,
        testName: test?.name,
        stressScore,
        brainState,
        baselineScore: baseline?.stressScore,
        confidence: confidenceFromSampleCount(readings.length),
        recommendedMusic: music,
      },
    })
  }

  if (!test || !resolvedId) {
    return (
      <div className="test-run-page">
        <p className="muted">Test not found.</p>
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/assessments')}>
          ← Back to assessments
        </button>
      </div>
    )
  }

  return (
    <div className="test-run-page">
      <h1>{test.name}</h1>

      {step === 'instructions' && (
        <>
          <div className="test-run-instructions">
            <div className="test-run-instr-box">
              <h2>Purpose</h2>
              <p>{test.purpose}</p>
              <p className="muted" style={{ marginTop: '0.5rem' }}>
                Estimated duration: <strong>{test.durationSec}s</strong>
              </p>
              <p className="muted">What it measures: {test.measures}</p>
            </div>
            <div className="test-run-instr-box">
              <h2>Instructions</h2>
              <ul className="test-run-list">
                {test.instructions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {test.eyesClosed && (
                <p className="test-run-eyes">Keep your eyes closed until you hear the end sound.</p>
              )}
            </div>
          </div>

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
              placeholder="Or type ID"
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
              Start {test.durationSec}s test
            </button>
            {!activeDeviceId && <span className="muted">Select a device first</span>}
          </div>
        </>
      )}

      {step === 'running' && (
        <div className="test-run-running-layout">
          <div className="test-run-running-main">
            <p className="test-run-phase">{test.description}</p>
            <p className="test-run-timer">
              {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
            </p>
            <RunningVisual testId={resolvedId} />
          </div>
          <aside className="test-run-running-panel">
            <p className="test-run-panel-title">Reminder</p>
            <ul className="test-run-list">
              {test.instructions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {step === 'done' && (
        <div className="test-run-done">
          <span className="test-run-done-icon">{test.eyesClosed ? '◎' : '✓'}</span>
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
