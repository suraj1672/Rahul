import { useEffect, useState } from 'react'
import { push, ref, set, onValue } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'
import type { AdaptationEvent } from '@/lib/adaptive/rules'
import type { MusicParams } from '@/lib/music/params'

const LOCAL_KEY = 'neurocalm_music_sessions'

export type MusicSessionRecord = {
  sessionId: string
  userId: string
  deviceId: string
  assessmentType: 'adaptive_music'
  startedAt: number
  endedAt?: number
  initialStress: number
  finalStress?: number
  stressReduction?: number
  outcome?: 'improved' | 'unchanged' | 'worsened'
  tracksGenerated: number
  bestTempo?: number
  bestInstrument?: string
  durationSec?: number
  userRating?: number
  userFeedback?: string
  likedMusic?: boolean
  feltCalmer?: boolean
  tempoFeedback?: string
  preferredInstrument?: string
}

export type GeneratedTrackRecord = {
  trackId: string
  sessionId: string
  tempo: number
  key: string
  scale: string
  instrument: string
  durationSeconds: number
  fileUrl: string
  stressBefore: number
  stressAfter?: number
  createdAt: number
  params: MusicParams
}

function readLocal(): MusicSessionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    return raw ? JSON.parse(raw) as MusicSessionRecord[] : []
  } catch {
    return []
  }
}

function writeLocal(list: MusicSessionRecord[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list))
  window.dispatchEvent(new Event('neurocalm_music_updated'))
}

export function useMusicSessions(userId: string | null) {
  const [sessions, setSessions] = useState<MusicSessionRecord[]>([])
  const [loading, setLoading] = useState(!!userId)

  useEffect(() => {
    if (!userId) {
      setSessions([])
      setLoading(false)
      return
    }
    if (!db) {
      const load = () => setSessions(readLocal().filter((s) => s.userId === userId).sort((a, b) => b.startedAt - a.startedAt))
      load()
      setLoading(false)
      const onUp = () => load()
      window.addEventListener('neurocalm_music_updated', onUp)
      return () => window.removeEventListener('neurocalm_music_updated', onUp)
    }
    const unsub = onValue(ref(db, DB_PATHS.musicSessions(userId)), (snap) => {
      const val = snap.val()
      const list = val ? Object.values(val as Record<string, MusicSessionRecord>) : []
      setSessions(list.sort((a, b) => b.startedAt - a.startedAt))
      setLoading(false)
    })
    return () => unsub()
  }, [userId])

  return { sessions, loading }
}

export async function saveMusicSession(session: MusicSessionRecord) {
  if (db) {
    const r = push(ref(db, DB_PATHS.musicSessions(session.userId)))
    await set(r, { ...session, sessionId: r.key })
    return r.key ?? session.sessionId
  }
  const list = readLocal()
  list.unshift(session)
  writeLocal(list)
  return session.sessionId
}

export async function saveGeneratedTrack(userId: string, track: GeneratedTrackRecord) {
  if (!db) return track.trackId
  const r = push(ref(db, DB_PATHS.generatedTracks(userId)))
  await set(r, { ...track, trackId: r.key })
  return r.key
}

export async function saveAdaptationEvent(userId: string, sessionId: string, event: AdaptationEvent) {
  if (!db) return
  const r = push(ref(db, DB_PATHS.adaptationEvents(userId)))
  await set(r, { ...event, sessionId })
}

export function exportTrainingRow(row: Record<string, unknown>) {
  return row
}
