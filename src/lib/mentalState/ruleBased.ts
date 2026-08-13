import { categoryFromScore } from '@/config/stressConfig'
import type { BaselineMetrics } from '@/lib/constants'
import type { EegFeatures } from '@/lib/eeg/features'
import { confidenceFromSampleCount, getStressLevel, levelFromStressScore, stressScoreFromBands } from '@/lib/stress'
import type { MentalStateEstimate, MentalStateModel } from './types'

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n))
}

export class RuleBasedMentalStateModel implements MentalStateModel {
  predict(features: EegFeatures, baseline?: BaselineMetrics | null, sampleCount = 0): MentalStateEstimate {
    const stressScore = stressScoreFromBands(features.alpha, features.beta)
    const stressLevel = getStressLevel(features.alpha, features.beta || 0.001)
    const relaxationScore = Math.round(clamp01(features.alpha / (features.alpha + features.beta + 0.001)) * 100)
    const arousal = clamp01((features.beta + features.gamma) / (features.alpha + features.theta + features.beta + features.gamma + 0.001))
    const valence = clamp01(0.35 + features.alpha * 0.7 - features.beta * 0.35)
    const cognitiveLoad = Math.round(clamp01((features.beta + features.theta * 0.5) / (features.alpha + 0.2)) * 100)
    const baselineDeviation = baseline
      ? Math.round((stressScore - baseline.stressScore) * 10) / 10
      : features.baselineDeviation

    return {
      stressScore,
      stressLevel,
      stressCategory: categoryFromScore(stressScore),
      valence: Math.round(valence * 100) / 100,
      arousal: Math.round(arousal * 100) / 100,
      relaxationScore,
      cognitiveLoad,
      confidence: confidenceFromSampleCount(sampleCount) / 100,
      baselineDeviation,
      features,
    }
  }
}

/** Placeholder for a later trained model. Falls back to the rule-based estimator. */
export class MLMentalStateModel extends RuleBasedMentalStateModel {
  override predict(features: EegFeatures, baseline?: BaselineMetrics | null, sampleCount = 0): MentalStateEstimate {
    return super.predict(features, baseline, sampleCount)
  }
}

export const defaultMentalStateModel: MentalStateModel = new RuleBasedMentalStateModel()

export function estimateMentalState(
  features: EegFeatures,
  baseline?: BaselineMetrics | null,
  sampleCount = 0
): MentalStateEstimate {
  return defaultMentalStateModel.predict(features, baseline, sampleCount)
}

export { levelFromStressScore }
