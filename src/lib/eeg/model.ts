import type { EegBands, EegReading } from '@/hooks/useEegLive'
import { extractBands } from '@/hooks/useEegLive'

/** Common EEG model used by preprocessing, features, and adaptive music. */
export type EegSample = {
  timestamp: number
  deviceId?: string
  userId?: string
  rawEeg?: number
  delta?: number
  theta?: number
  alpha?: number
  beta?: number
  gamma?: number
  stressIndex?: number
  dominantHz?: number
  signalQuality?: number
}

export function toEegSample(reading: EegReading | null, extras?: { userId?: string }): EegSample | null {
  if (!reading) return null
  const bands = extractBands(reading)
  const ts = typeof reading.timestamp === 'number'
    ? reading.timestamp
    : typeof reading.ts === 'number'
      ? reading.ts
      : Date.now()
  const rawVal = reading.raw
  const rawEegVal = reading.rawEeg
  const raw = typeof rawVal === 'number' ? rawVal : typeof rawEegVal === 'number' ? rawEegVal : undefined
  const qualityVal = reading.signalQuality
  const quality = typeof qualityVal === 'number' ? qualityVal : undefined
  return {
    timestamp: ts < 1e12 ? Date.now() : ts,
    deviceId: reading.deviceId != null ? String(reading.deviceId) : undefined,
    userId: extras?.userId,
    rawEeg: raw,
    delta: bands.delta,
    theta: bands.theta ?? (typeof reading.theta === 'number' ? reading.theta : undefined),
    alpha: bands.alpha ?? (typeof reading.alpha === 'number' ? reading.alpha : undefined),
    beta: bands.beta ?? (typeof reading.beta === 'number' ? reading.beta : undefined),
    gamma: bands.gamma,
    stressIndex: typeof reading.stressIndex === 'number' ? reading.stressIndex : undefined,
    dominantHz: typeof reading.dominantHz === 'number' ? reading.dominantHz : undefined,
    signalQuality: quality,
  }
}

export function bandsFromSample(s: EegSample): EegBands {
  return { delta: s.delta, theta: s.theta, alpha: s.alpha, beta: s.beta, gamma: s.gamma }
}
