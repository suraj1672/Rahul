import type { BaselineMetrics } from '@/lib/constants'
import type { EegSample } from './model'

export type EegFeatures = {
  delta: number
  theta: number
  alpha: number
  beta: number
  gamma: number
  thetaBetaRatio: number
  alphaBetaRatio: number
  betaAlphaRatio: number
  alphaThetaRatio: number
  rollingMeanAlpha: number
  rollingStdAlpha: number
  signalStability: number
  baselineDeviation: number
  recoveryRate: number
  signalQuality: number
}

function n(v: number | undefined) {
  return typeof v === 'number' && !Number.isNaN(v) ? v : 0
}

function std(values: number[]) {
  if (values.length < 2) return 0
  const m = values.reduce((a, b) => a + b, 0) / values.length
  return Math.sqrt(values.reduce((s, x) => s + (x - m) ** 2, 0) / (values.length - 1))
}

export function extractFeatures(
  sample: EegSample,
  history: EegSample[] = [],
  baseline?: BaselineMetrics | null
): EegFeatures {
  const delta = n(sample.delta)
  const theta = n(sample.theta)
  const alpha = n(sample.alpha)
  const beta = n(sample.beta)
  const gamma = n(sample.gamma)
  const alphas = history.map((h) => n(h.alpha))
  const rollingMeanAlpha = alphas.length ? alphas.reduce((a, b) => a + b, 0) / alphas.length : alpha
  const rollingStdAlpha = std(alphas)
  const signalStability = Math.max(0, 100 - rollingStdAlpha * 400)
  const currentRatio = alpha > 0 ? beta / alpha : 0
  const baselineDeviation = baseline
    ? Math.abs(currentRatio - baseline.betaAlphaRatio) * 100
    : 0
  const first = history[0]
  const recoveryRate = first && n(first.beta) > 0 && beta > 0
    ? ((n(first.alpha) / n(first.beta)) - (alpha / (beta || 0.001))) * 100
    : 0

  return {
    delta,
    theta,
    alpha,
    beta,
    gamma,
    thetaBetaRatio: beta > 0 ? theta / beta : 0,
    alphaBetaRatio: beta > 0 ? alpha / beta : 0,
    betaAlphaRatio: alpha > 0 ? beta / alpha : 0,
    alphaThetaRatio: theta > 0 ? alpha / theta : 0,
    rollingMeanAlpha,
    rollingStdAlpha,
    signalStability,
    baselineDeviation,
    recoveryRate,
    signalQuality: typeof sample.signalQuality === 'number' ? sample.signalQuality : signalStability,
  }
}
