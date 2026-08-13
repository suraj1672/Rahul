import { STRESS_THRESHOLDS, type BrainState, type StressLevel } from './constants'

/** Compute stress level from alpha/beta ratio (higher ratio = calmer). */
export function getStressLevel(alpha: number, beta: number): StressLevel {
  if (beta <= 0) return 'calm'
  const ratio = alpha / beta
  if (ratio >= STRESS_THRESHOLDS.CALM) return 'calm'
  if (ratio >= STRESS_THRESHOLDS.MODERATE) return 'moderate'
  return 'stress'
}

/** Device stressIndex: 0 = max stress, 1 = max calm. */
export function getStressLevelFromIndex(stressIndex: number): StressLevel {
  if (stressIndex >= 0.66) return 'calm'
  if (stressIndex >= 0.33) return 'moderate'
  return 'stress'
}

/** 0–100 stress score (higher = more stressed). Inverse of calm index. */
export function stressScoreFromIndex(stressIndex: number): number {
  return Math.round((1 - Math.min(1, Math.max(0, stressIndex))) * 100)
}

export function stressScoreFromBands(alpha: number, beta: number): number {
  const denom = alpha + beta
  if (denom <= 0) return 50
  const calmIndex = alpha / (denom + 0.001)
  return stressScoreFromIndex(calmIndex)
}

export function getStressColor(level: StressLevel): string {
  switch (level) {
    case 'calm': return 'var(--calm)'
    case 'moderate': return 'var(--moderate)'
    case 'stress': return 'var(--stress)'
  }
}

export function getStressLabel(level: StressLevel): string {
  switch (level) {
    case 'calm': return 'Calm'
    case 'moderate': return 'Moderate'
    case 'stress': return 'Stress'
  }
}

export function levelFromStressScore(score: number): StressLevel {
  if (score <= 33) return 'calm'
  if (score <= 66) return 'moderate'
  return 'stress'
}

/** Infer dominant brain state from band powers and stress. */
export function getDominantBrainState(bands: {
  delta?: number
  theta?: number
  alpha?: number
  beta?: number
  gamma?: number
}): BrainState {
  const delta = bands.delta ?? 0
  const theta = bands.theta ?? 0
  const alpha = bands.alpha ?? 0
  const beta = bands.beta ?? 0
  const gamma = bands.gamma ?? 0
  const max = Math.max(delta, theta, alpha, beta, gamma)

  if (max === alpha && alpha >= beta) return 'relaxed'
  if (max === beta || (beta > alpha && gamma > theta)) return 'highly_alert'
  if (max === theta || (theta > alpha && theta > beta)) return 'mentally_fatigued'
  if (beta >= alpha * 0.8 && beta > theta) return 'focused'
  return 'relaxed'
}

export function confidenceFromSampleCount(n: number, expected = 15): number {
  if (n <= 0) return 0
  return Math.min(100, Math.round((n / expected) * 100))
}
