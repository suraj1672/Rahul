import { STRESS_THRESHOLDS, type StressLevel } from './constants'

/** Compute stress level from alpha/beta ratio (higher ratio = calmer). */
export function getStressLevel(alpha: number, beta: number): StressLevel {
  if (beta <= 0) return 'calm'
  const ratio = alpha / beta
  if (ratio >= STRESS_THRESHOLDS.CALM) return 'calm'
  if (ratio >= STRESS_THRESHOLDS.MODERATE) return 'moderate'
  return 'stress'
}

/** If device sends precomputed stressIndex (e.g. 0–1), map to level. */
export function getStressLevelFromIndex(stressIndex: number): StressLevel {
  if (stressIndex >= 0.66) return 'calm'
  if (stressIndex >= 0.33) return 'moderate'
  return 'stress'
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
