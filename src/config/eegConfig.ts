export const EEG_CONFIG = {
  samplingRateHz: 256,
  windowSeconds: 5,
  overlap: 0.5,
  notchHz: 50,
  bandpassHz: { low: 1, high: 45 } as const,
  historyLimit: 120,
  spikeFactor: 3.2,
  smoothAlpha: 0.35,
  rollingWindow: 8,
} as const
