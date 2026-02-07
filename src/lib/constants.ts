// EEG stress classification: alpha/beta ratio (higher = calmer)
// Typical ranges from literature; tune per device
export const STRESS_THRESHOLDS = {
  CALM: 1.0,      // alpha/beta >= 1.0 → calm
  MODERATE: 0.5,  // 0.5–1.0 → moderate
  // < 0.5 → stress
} as const

export type StressLevel = 'calm' | 'moderate' | 'stress'

export const TEST_TYPES = [
  { id: 'baseline', name: 'Baseline (Rest)', durationSec: 120, description: 'Eyes closed, relaxed. Establishes your calm baseline.' },
  { id: 'focus', name: 'Focus Task', durationSec: 90, description: 'Mental focus task. We measure alertness (beta).' },
  { id: 'stress', name: 'Stress Task', durationSec: 90, description: 'Time-pressured task. We measure stress response.' },
  { id: 'recovery', name: 'Recovery (Post-Music)', durationSec: 120, description: 'After calming music. We check if stress reduced.' },
] as const

export type TestTypeId = typeof TEST_TYPES[number]['id']

// Song suggestions by stress level (royalty-free / placeholder names; replace with real tracks)
export const SONGS_BY_STRESS: Record<StressLevel, { id: string; name: string; category: string }[]> = {
  calm: [
    { id: 'evening-stillness', name: 'Evening Stillness', category: 'Alpha-wave ambient' },
    { id: 'ocean-calm', name: 'Ocean Calm', category: 'Nature soundscape' },
  ],
  moderate: [
    { id: 'gentle-mind-reset', name: 'Gentle Mind Reset', category: 'Slow piano & pads' },
    { id: 'deep-focus-flow', name: 'Deep Focus Flow', category: 'Alpha-wave ambient' },
  ],
  stress: [
    { id: 'gentle-mind-reset', name: 'Gentle Mind Reset', category: 'Emotional grounding' },
    { id: 'ocean-calm', name: 'Ocean Calm', category: 'Nature soundscape' },
    { id: 'deep-focus-flow', name: 'Deep Focus Flow', category: 'Calm focus' },
  ],
}

// Firebase paths (match your device write structure)
export const DB_PATHS = {
  users: (uid: string) => `users/${uid}`,
  userProfile: (uid: string) => `users/${uid}/profile`,
  sessions: (uid: string) => `users/${uid}/sessions`,
  session: (uid: string, sessionId: string) => `users/${uid}/sessions/${sessionId}`,
  eegLive: (deviceId: string) => `eeg_live/${deviceId}`,
  eegSessions: () => `eeg_sessions`,
  devices: () => `devices`,
} as const
