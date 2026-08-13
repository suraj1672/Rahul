import { useEffect, useState } from 'react'
import { ref, onValue, push, set } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'

const LOCAL_SESSIONS_KEY = 'neurocalm_sessions'

export type SessionReading = {
  alpha?: number
  beta?: number
  theta?: number
  delta?: number
  gamma?: number
  stressIndex?: number
  dominantHz?: number
  timestamp: number
}

export type TestSession = {
  id: string
  userId: string
  deviceId: string
  testType: string
  startTime: number
  endTime?: number
  durationSec?: number
  readings: SessionReading[]
  avgStressIndex?: number
  stressScore?: number
  finalStressLevel?: string
  brainState?: string
  eegBands?: {
    delta?: number
    theta?: number
    alpha?: number
    beta?: number
    gamma?: number
  }
  recommendedMusic?: string[]
  userFeedback?: string
}

function getLocalSessions(): TestSession[] {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw) as TestSession[]
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function setLocalSessions(sessions: TestSession[]) {
  localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(sessions))
  window.dispatchEvent(new Event('neurocalm_sessions_updated'))
}

export function useUserSessions(userId: string | null) {
  const [sessions, setSessions] = useState<TestSession[]>([])
  const [loading, setLoading] = useState(!!userId)

  useEffect(() => {
    if (!userId) {
      setSessions([])
      setLoading(false)
      return
    }
    if (!db) {
      const load = () => setSessions(getLocalSessions().sort((a, b) => b.startTime - a.startTime))
      load()
      setLoading(false)
      const onUpdate = () => load()
      window.addEventListener('neurocalm_sessions_updated', onUpdate)
      return () => window.removeEventListener('neurocalm_sessions_updated', onUpdate)
    }
    const r = ref(db, DB_PATHS.sessions(userId))
    const unsub = onValue(r, (snap) => {
      const val = snap.val()
      const list = val ? Object.values(val as Record<string, TestSession>) : []
      setSessions(list.sort((a, b) => b.startTime - a.startTime))
      setLoading(false)
    })
    return () => unsub()
  }, [userId])

  return { sessions, loading }
}

export type SaveSessionOpts = {
  durationSec?: number
  stressScore?: number
  brainState?: string
  eegBands?: TestSession['eegBands']
  recommendedMusic?: string[]
  userFeedback?: string
}

export async function saveSession(
  userId: string,
  deviceId: string,
  testType: string,
  readings: SessionReading[],
  finalStressLevel: string,
  opts: SaveSessionOpts = {}
) {
  const avgStress =
    readings.length > 0
      ? readings.reduce((s, r) => s + (r.stressIndex ?? 0), 0) / readings.length
      : 0

  const avgBands = (() => {
    if (readings.length === 0) return opts.eegBands
    const sum = { delta: 0, theta: 0, alpha: 0, beta: 0, gamma: 0, n: 0 }
    for (const r of readings) {
      sum.delta += r.delta ?? 0
      sum.theta += r.theta ?? 0
      sum.alpha += r.alpha ?? 0
      sum.beta += r.beta ?? 0
      sum.gamma += r.gamma ?? 0
      sum.n++
    }
    if (sum.n === 0) return opts.eegBands
    return {
      delta: sum.delta / sum.n,
      theta: sum.theta / sum.n,
      alpha: sum.alpha / sum.n,
      beta: sum.beta / sum.n,
      gamma: sum.gamma / sum.n,
    }
  })()

  const startTime = readings[0]?.timestamp ?? Date.now()
  const endTime = Date.now()
  const session: TestSession = {
    id: 'sess_' + Date.now(),
    userId,
    deviceId,
    testType,
    startTime,
    endTime,
    durationSec: opts.durationSec ?? Math.round((endTime - startTime) / 1000),
    readings,
    avgStressIndex: Math.round(avgStress * 100) / 100,
    stressScore: opts.stressScore,
    finalStressLevel,
    brainState: opts.brainState,
    eegBands: avgBands,
    recommendedMusic: opts.recommendedMusic,
    userFeedback: opts.userFeedback,
  }
  if (db) {
    const sessionsRef = ref(db, DB_PATHS.sessions(userId))
    const newRef = push(sessionsRef)
    await set(newRef, { ...session, id: newRef.key })
    return newRef.key
  }
  const local = getLocalSessions()
  local.unshift(session)
  setLocalSessions(local)
  return session.id
}

export async function updateSessionFeedback(userId: string, sessionId: string, feedback: string) {
  if (db) {
    const r = ref(db, `${DB_PATHS.sessions(userId)}/${sessionId}/userFeedback`)
    await set(r, feedback)
    return
  }
  const local = getLocalSessions()
  const idx = local.findIndex((s) => s.id === sessionId)
  if (idx >= 0) {
    local[idx] = { ...local[idx], userFeedback: feedback }
    setLocalSessions(local)
  }
}
