// EEG stress classification: alpha/beta ratio (higher = calmer)
export const STRESS_THRESHOLDS = {
  CALM: 1.0,
  MODERATE: 0.5,
} as const

export type StressLevel = 'calm' | 'moderate' | 'stress'

// Reason for visiting (login dropdown)
export const REASONS = [
  { id: 'stressed', label: 'Feeling stressed' },
  { id: 'difficulty-relaxing', label: 'Difficulty relaxing' },
  { id: 'easily-overwhelmed', label: 'Easily overwhelmed' },
  { id: 'check-stress', label: 'Want to check stress levels' },
  { id: 'easily-distracted', label: 'Easily distracted' },
  { id: 'trouble-concentrating', label: 'Trouble concentrating' },
  { id: 'trouble-staying-awake', label: 'Trouble staying awake while studying' },
  { id: 'feeling-sleepy', label: 'Feeling sleepy often' },
  { id: 'easily-irritated', label: 'Easily irritated' },
  { id: 'curious', label: 'Just curious about my brain activity' },
] as const

export type ReasonId = (typeof REASONS)[number]['id']

// General tests (all users see these)
export const GENERAL_TESTS = [
  { id: 'resting', name: 'Resting Test', durationSec: 60, description: 'Sit quietly with eyes open. Measures your resting brain state.', eyesClosed: false },
  { id: 'relaxation', name: 'Relaxation Test', durationSec: 60, description: 'Close your eyes and breathe slowly. Measures relaxation response.', eyesClosed: true },
  { id: 'cognitive', name: 'Cognitive Test', durationSec: 60, description: 'Focus on a simple mental task. Measures focus and alertness.', eyesClosed: false },
  { id: 'stress', name: 'Stress Test', durationSec: 60, description: 'Short timed task. Measures stress response.', eyesClosed: false },
  { id: 'emotional', name: 'Emotional Response Test', durationSec: 60, description: 'Reflect on a calm memory. Measures emotional regulation.', eyesClosed: true },
] as const

export type GeneralTestId = (typeof GENERAL_TESTS)[number]['id']

// Recommended tests per reason (reason id -> test ids)
export const REASON_RECOMMENDED_TESTS: Record<ReasonId, GeneralTestId[]> = {
  stressed: ['stress', 'relaxation'],
  'difficulty-relaxing': ['relaxation', 'resting'],
  'easily-overwhelmed': ['stress', 'emotional'],
  'check-stress': ['resting', 'stress'],
  'easily-distracted': ['cognitive'],
  'trouble-concentrating': ['cognitive'],
  'trouble-staying-awake': ['cognitive', 'resting'],
  'feeling-sleepy': ['resting', 'cognitive'],
  'easily-irritated': ['emotional', 'stress'],
  curious: ['resting', 'relaxation', 'cognitive', 'stress', 'emotional'],
}

// Song suggestions by stress level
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

// Explanations per brain state (for results screen)
export const BRAIN_STATE_EXPLANATIONS: Record<StressLevel, string> = {
  calm: 'Your brainwaves show a relaxed, calm state. Alpha activity is dominant, which is associated with relaxed focus and reduced stress. This is a good baseline to return to when you feel stressed.',
  moderate: 'Your brainwaves indicate a moderate level of alertness. You’re neither highly stressed nor fully relaxed. Short breaks, breathing exercises, or calming music can help shift you toward a calmer state.',
  stress: 'Your brainwaves suggest elevated stress or alertness. Beta activity is higher, which is common during focus, worry, or tension. We recommend the suggested calming music and a few minutes of rest to help your brain return to a calmer state.',
}

// Firebase paths – set VITE_FIREBASE_LIVE_PATH in .env if your sensors use a different path (e.g. "sensors")
const LIVE_PATH_PREFIX = typeof import.meta.env.VITE_FIREBASE_LIVE_PATH === 'string' && import.meta.env.VITE_FIREBASE_LIVE_PATH
  ? import.meta.env.VITE_FIREBASE_LIVE_PATH
  : 'eeg_live'

export const DB_PATHS = {
  users: (uid: string) => `users/${uid}`,
  userProfile: (uid: string) => `users/${uid}/profile`,
  sessions: (uid: string) => `users/${uid}/sessions`,
  session: (uid: string, sessionId: string) => `users/${uid}/sessions/${sessionId}`,
  eegLiveRoot: () => LIVE_PATH_PREFIX,
  eegLive: (deviceId: string) => `${LIVE_PATH_PREFIX}/${deviceId}`,
  eegSessions: () => `eeg_sessions`,
  devices: () => `devices`,
} as const
