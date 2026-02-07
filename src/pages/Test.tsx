import { useState, useRef, useEffect } from 'react'
import { useUser } from '@/contexts/UserContext'
import { useDevices } from '@/hooks/useDevices'
import { useEegLive } from '@/hooks/useEegLive'
import { saveSession, type SessionReading } from '@/hooks/useEegSessions'
import { TEST_TYPES, SONGS_BY_STRESS, type TestTypeId, type StressLevel } from '@/lib/constants'
import { getStressLevel, getStressLevelFromIndex, getStressColor, getStressLabel } from '@/lib/stress'
import MusicPlayer from '@/components/MusicPlayer'
import './Test.css'

type Step = 'select' | 'running' | 'results'

export default function Test() {
  const { user } = useUser()
  const { devices, loading: devicesLoading } = useDevices()
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [manualDeviceId, setManualDeviceId] = useState('')
  const [testType, setTestType] = useState<TestTypeId>('baseline')
  const activeDeviceId = deviceId || (manualDeviceId.trim() || null)
  const [step, setStep] = useState<Step>('select')
  const [countdown, setCountdown] = useState(0)
  const [readings, setReadings] = useState<SessionReading[]>([])
  const [saved, setSaved] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const collectRef = useRef<() => void>(() => {})

  const { data: liveEeg } = useEegLive(step === 'running' ? activeDeviceId : null)
  const currentTest = TEST_TYPES.find((t) => t.id === testType)!

  // Collect a reading from live data
  const collectReading = () => {
    if (!liveEeg) return
    const alpha = typeof liveEeg.alpha === 'number' ? liveEeg.alpha : 0
    const beta = typeof liveEeg.beta === 'number' ? liveEeg.beta : 1
    const stressIndex = typeof liveEeg.stressIndex === 'number' ? liveEeg.stressIndex : null
    let level: StressLevel
    if (stressIndex != null) {
      level = getStressLevelFromIndex(stressIndex)
    } else {
      level = getStressLevel(alpha, beta)
    }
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

  // Sample readings every 3 seconds while test is running
  useEffect(() => {
    if (step !== 'running') return
    const id = setInterval(() => collectRef.current(), 3000)
    return () => clearInterval(id)
  }, [step])

  // Countdown timer
  useEffect(() => {
    if (step !== 'running' || countdown <= 0) return
    intervalRef.current = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [step, countdown])

  useEffect(() => {
    if (step === 'running' && countdown === 0) {
      setStep('results')
    }
  }, [step, countdown])

  const startTest = () => {
    if (!activeDeviceId) return
    setReadings([])
    setCountdown(currentTest.durationSec)
    setStep('running')
  }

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

  const handleSave = async () => {
    if (!user || saved) return
    const level = avgStressLevel()
    await saveSession(user!.localId, activeDeviceId!, testType, readings, level)
    setSaved(true)
  }

  const suggestedSongs = step === 'results' ? SONGS_BY_STRESS[avgStressLevel()] : []

  return (
    <div className="test-page">
      <h1>Run EEG test</h1>

      {step === 'select' && (
        <div className="test-setup">
          <div className="test-field">
            <label>Device</label>
            <select
              value={deviceId ?? ''}
              onChange={(e) => {
                setDeviceId(e.target.value || null)
                if (e.target.value) setManualDeviceId('')
              }}
              disabled={devicesLoading}
            >
              <option value="">Select device or enter ID below…</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name ?? d.id}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Or type device ID (e.g. from your EEG hardware)"
              value={manualDeviceId}
              onChange={(e) => {
                setManualDeviceId(e.target.value)
                if (e.target.value.trim()) setDeviceId(null)
              }}
              className="test-manual-id"
            />
          </div>
          <div className="test-field">
            <label>Test type</label>
            <select value={testType} onChange={(e) => setTestType(e.target.value as TestTypeId)}>
              {TEST_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.durationSec}s)</option>
              ))}
            </select>
            <p className="test-desc">{currentTest.description}</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={startTest}
            disabled={!activeDeviceId}
          >
            Start test
          </button>
        </div>
      )}

      {step === 'running' && (
        <div className="test-running">
          <p className="test-instruction">{currentTest.name}</p>
          <p className="test-timer">{Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}</p>
          <div className="live-eeg">
            <h3>Live EEG</h3>
            {liveEeg ? (
              <div className="live-eeg-values">
                <span>Alpha: {typeof liveEeg.alpha === 'number' ? liveEeg.alpha.toFixed(2) : '–'}</span>
                <span>Beta: {typeof liveEeg.beta === 'number' ? liveEeg.beta.toFixed(2) : '–'}</span>
                <span>Stress index: {typeof liveEeg.stressIndex === 'number' ? liveEeg.stressIndex.toFixed(2) : '–'}</span>
              </div>
            ) : (
              <p className="muted">Waiting for data from device… Ensure your hardware writes to <code>eeg_live/{activeDeviceId}</code>.</p>
            )}
          </div>
          <p className="muted small">Readings are sampled every 3s. Complete the task until the timer ends.</p>
        </div>
      )}

      {step === 'results' && (
        <div className="test-results">
          <h2>Test complete</h2>
          <div
            className="stress-badge"
            style={{ borderColor: getStressColor(avgStressLevel()) }}
          >
            {getStressLabel(avgStressLevel())}
          </div>
          <p className="results-summary">
            {readings.length} readings collected. Average stress level: <strong>{getStressLabel(avgStressLevel())}</strong>.
          </p>

          <section className="suggested-songs">
            <h3>Suggested calming music</h3>
            <p className="muted">Based on your current level, we recommend:</p>
            <ul>
              {suggestedSongs.map((s) => (
                <li key={s.id}>
                  <span className="song-name">{s.name}</span>
                  <span className="song-cat">{s.category}</span>
                </li>
              ))}
            </ul>
            <MusicPlayer suggestedSongs={suggestedSongs} />
          </section>

          {user && (
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saved}
            >
              {saved ? 'Saved' : 'Save session to history'}
            </button>
          )}

          <div className="results-actions">
            <button className="btn btn-ghost" onClick={() => { setStep('select'); setDeviceId(null); setManualDeviceId(''); }}>
              Run another test
            </button>
          </div>
        </div>
      )}

      <p className="test-firebase-note">
        Live data is read from Firebase <code>eeg_live/&lt;deviceId&gt;</code>. Your device should write <code>alpha</code>, <code>beta</code>, and optionally <code>stressIndex</code> (0–1) and <code>timestamp</code>.
      </p>
    </div>
  )
}
