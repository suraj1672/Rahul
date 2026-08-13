import { useEffect, useMemo, useRef, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { db } from '@/lib/firebase'
import { DB_PATHS } from '@/lib/constants'

export type EegBands = {
  delta?: number
  theta?: number
  alpha?: number
  beta?: number
  gamma?: number
}

export type EegReading = Record<string, unknown> & {
  deviceId?: string | number
  label?: string
  ts?: number
  timestamp?: number
  dominantHz?: number
  alpha?: number
  beta?: number
  theta?: number
  stressIndex?: number
  bands?: EegBands
}

export function extractBands(data: EegReading | null): EegBands {
  if (!data) return {}
  if (data.bands && typeof data.bands === 'object') {
    return {
      delta: typeof data.bands.delta === 'number' ? data.bands.delta : undefined,
      theta: typeof data.bands.theta === 'number' ? data.bands.theta : undefined,
      alpha: typeof data.bands.alpha === 'number' ? data.bands.alpha : undefined,
      beta: typeof data.bands.beta === 'number' ? data.bands.beta : undefined,
      gamma: typeof data.bands.gamma === 'number' ? data.bands.gamma : undefined,
    }
  }
  return {
    alpha: typeof data.alpha === 'number' ? data.alpha : undefined,
    beta: typeof data.beta === 'number' ? data.beta : undefined,
    theta: typeof data.theta === 'number' ? data.theta : undefined,
  }
}

export function useEegLive(deviceId: string | null) {
  const [data, setData] = useState<EegReading | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<EegReading[]>([])
  const lastTs = useRef<number | null>(null)

  useEffect(() => {
    if (!deviceId || !db) {
      setData(null)
      setHistory([])
      return
    }
    const path = DB_PATHS.eegLive(deviceId)
    const r = ref(db, path)
    const unsub = onValue(
      r,
      (snap) => {
        const val = snap.val()
        const reading: EegReading | null = val
          ? typeof val === 'object'
            ? (val as EegReading)
            : { raw: val }
          : null
        setData(reading)
        setError(null)
        if (reading) {
          const ts = typeof reading.ts === 'number'
            ? reading.ts
            : typeof reading.timestamp === 'number'
              ? reading.timestamp
              : Date.now()
          if (lastTs.current !== ts) {
            lastTs.current = ts
            setHistory((prev) => [...prev.slice(-119), { ...reading, timestamp: ts }])
          }
        }
      },
      (err) => setError(err.message)
    )
    return () => unsub()
  }, [deviceId])

  const bands = useMemo(() => extractBands(data), [data])
  const connected = data != null && !error
  const hasSignal = connected && (
    typeof data?.stressIndex === 'number' ||
    typeof data?.alpha === 'number' ||
    typeof bands.alpha === 'number' ||
    Object.keys(bands).length > 0
  )

  return { data, error, history, bands, connected, hasSignal }
}
