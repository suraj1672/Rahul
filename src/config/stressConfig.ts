export const STRESS_CONFIG = {
  /** Existing NeuroCalm alpha/beta ratio thresholds (higher = calmer). */
  alphaBeta: {
    calm: 1.0,
    moderate: 0.5,
  },
  /** Existing stressIndex (0 stress … 1 calm) thresholds. */
  stressIndex: {
    calm: 0.66,
    moderate: 0.33,
  },
  /** 0–100 stress score buckets for the adaptive UI. */
  scoreBands: {
    relaxedMax: 25,
    mildMax: 50,
    highMax: 75,
  },
  confidenceExpectedSamples: 20,
} as const

export type StressCategory = 'relaxed' | 'mild' | 'high' | 'very_high'

export const STRESS_CATEGORY_LABELS: Record<StressCategory, string> = {
  relaxed: 'Relaxed',
  mild: 'Mild stress',
  high: 'High stress',
  very_high: 'Very high stress',
}

export function categoryFromScore(score: number): StressCategory {
  if (score <= STRESS_CONFIG.scoreBands.relaxedMax) return 'relaxed'
  if (score <= STRESS_CONFIG.scoreBands.mildMax) return 'mild'
  if (score <= STRESS_CONFIG.scoreBands.highMax) return 'high'
  return 'very_high'
}
