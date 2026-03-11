import { useEffect, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'

export type EegReading = Record<string, unknown> & {
  alpha?: number
  beta?: number
  theta?: number
  stressIndex?: number
  timestamp?: number
}

export function useEegLive(deviceId: string | null) {
  const [data, setData] = useState<EegReading | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!deviceId || !db) {
      setData(null)
      return
    }
    const path = DB_PATHS.eegLive(deviceId)
    const r = ref(db, path)
    const unsub = onValue(
      r,
      (snap) => {
        const val = snap.val()
        setData(val ? (typeof val === 'object' ? val : { raw: val }) : null)
        setError(null)
      },
      (err) => setError(err.message)
    )
    return () => unsub()
  }, [deviceId, db])

  return { data, error }
}
