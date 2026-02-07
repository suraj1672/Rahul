import { useEffect, useState } from 'react'
import { ref, onValue, push, set } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'

const LOCAL_SESSIONS_KEY = 'neurocalm_sessions'

export type SessionReading = {
  alpha?: number
  beta?: number
  theta?: number
  stressIndex?: number
  timestamp: number
}

export type TestSession = {
  id: string
  userId: string
  deviceId: string
  testType: string
  startTime: number
  endTime?: number
  readings: SessionReading[]
  avgStressIndex?: number
  finalStressLevel?: string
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

export async function saveSession(
  userId: string,
  deviceId: string,
  testType: string,
  readings: SessionReading[],
  finalStressLevel: string
) {
  const avgStress =
    readings.length > 0
      ? readings.reduce((s, r) => s + (r.stressIndex ?? 0), 0) / readings.length
      : 0
  const startTime = readings[0]?.timestamp ?? Date.now()
  const session: TestSession = {
    id: 'sess_' + Date.now(),
    userId,
    deviceId,
    testType,
    startTime,
    endTime: Date.now(),
    readings,
    avgStressIndex: Math.round(avgStress * 100) / 100,
    finalStressLevel,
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
