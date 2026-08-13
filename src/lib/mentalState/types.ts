import type { StressCategory } from '@/config/stressConfig'
import type { BaselineMetrics } from '@/lib/constants'
import type { EegFeatures } from '@/lib/eeg/features'

export type MentalStateEstimate = {
  stressScore: number
  stressLevel: 'calm' | 'moderate' | 'stress'
  stressCategory: StressCategory
  valence: number
  arousal: number
  relaxationScore: number
  cognitiveLoad: number
  confidence: number
  baselineDeviation: number
  features: EegFeatures
}

export interface MentalStateModel {
  predict(features: EegFeatures, baseline?: BaselineMetrics | null, sampleCount?: number): MentalStateEstimate
}
