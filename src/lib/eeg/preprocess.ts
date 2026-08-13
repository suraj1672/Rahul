import { EEG_CONFIG } from '@/config/eegConfig'
import type { EegSample } from './model'

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n))
}

function mean(values: number[]) {
  if (!values.length) return 0
  return values.reduce((a, b) => a + b, 0) / values.length
}

function stdev(values: number[]) {
  if (values.length < 2) return 0
  const m = mean(values)
  const v = values.reduce((s, x) => s + (x - m) ** 2, 0) / (values.length - 1)
  return Math.sqrt(v)
}

/** Smooth band values, drop spikes, fill missing fields. Does not apply raw FFT filters. */
export function preprocessBandSample(sample: EegSample, history: EegSample[]): EegSample {
  const keys = ['delta', 'theta', 'alpha', 'beta', 'gamma'] as const
  const next: EegSample = { ...sample }

  for (const key of keys) {
    const current = sample[key]
    if (typeof current !== 'number' || Number.isNaN(current)) {
      const prev = [...history].reverse().find((h) => typeof h[key] === 'number')
      next[key] = prev?.[key]
      continue
    }
    const recent = history.map((h) => h[key]).filter((v): v is number => typeof v === 'number')
    const m = mean(recent)
    const sd = stdev(recent)
    let value = clamp01(current)
    if (recent.length >= 4 && sd > 0 && Math.abs(value - m) > EEG_CONFIG.spikeFactor * sd) {
      value = m
    }
    const last = recent[recent.length - 1]
    if (typeof last === 'number') {
      value = last * (1 - EEG_CONFIG.smoothAlpha) + value * EEG_CONFIG.smoothAlpha
    }
    next[key] = clamp01(value)
  }

  return next
}

export function rollingAverage(history: EegSample[], window = EEG_CONFIG.rollingWindow): EegSample | null {
  const slice = history.slice(-window)
  if (!slice.length) return null
  const avg = (key: keyof EegSample) => {
    const vals = slice.map((s) => s[key]).filter((v): v is number => typeof v === 'number')
    return vals.length ? mean(vals) : undefined
  }
  return {
    timestamp: slice[slice.length - 1].timestamp,
    deviceId: slice[slice.length - 1].deviceId,
    userId: slice[slice.length - 1].userId,
    delta: avg('delta'),
    theta: avg('theta'),
    alpha: avg('alpha'),
    beta: avg('beta'),
    gamma: avg('gamma'),
    stressIndex: avg('stressIndex'),
    dominantHz: avg('dominantHz'),
    signalQuality: avg('signalQuality'),
  }
}
