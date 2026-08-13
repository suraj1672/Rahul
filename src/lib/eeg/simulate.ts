import type { EegSample } from './model'

/** Demo-only EEG stream. Never used unless the Adaptive page enables simulation. */
export function createSimulatedSample(t: number, towardCalm = 0): EegSample {
  const wave = Math.sin(t / 1800)
  const stress = Math.max(0.15, Math.min(0.85, 0.42 + wave * 0.12 - towardCalm * 0.18))
  const alpha = 0.25 + (1 - stress) * 0.35
  const beta = 0.18 + stress * 0.28
  const theta = 0.12 + Math.abs(wave) * 0.08
  const delta = 0.08
  const gamma = 0.06 + stress * 0.08
  const total = delta + theta + alpha + beta + gamma
  return {
    timestamp: Date.now(),
    deviceId: 'sim',
    delta: delta / total,
    theta: theta / total,
    alpha: alpha / total,
    beta: beta / total,
    gamma: gamma / total,
    stressIndex: 1 - stress,
    dominantHz: 8 + (1 - stress) * 4,
    signalQuality: 88,
  }
}
