export const MUSIC_CONFIG = {
  baselineWindowSec: 15,
  segmentSec: 30,
  evaluationIntervalSec: 10,
  totalSessionSec: 210,
  defaultVolume: 0.55,
} as const

export const KEYS = ['C', 'D', 'E', 'F', 'G', 'A'] as const
export type MusicKey = (typeof KEYS)[number]
