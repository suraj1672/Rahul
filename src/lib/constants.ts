// EEG stress classification: alpha/beta ratio (higher = calmer)
export const STRESS_THRESHOLDS = {
  CALM: 1.0,
  MODERATE: 0.5,
} as const

export type StressLevel = 'calm' | 'moderate' | 'stress'

export type BrainState = 'relaxed' | 'focused' | 'mentally_fatigued' | 'highly_alert'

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

export type AssessmentTest = {
  id: string
  name: string
  durationSec: number
  purpose: string
  measures: string
  instructions: string[]
  eyesClosed: boolean
  description: string
}

/** Full assessment test library */
export const GENERAL_TESTS: readonly AssessmentTest[] = [
  {
    id: 'resting',
    name: 'Resting Stress Assessment',
    durationSec: 60,
    purpose: 'Establish your resting stress level with eyes open and no task.',
    measures: 'Baseline stress score, alpha/beta ratio, dominant brain state at rest.',
    instructions: [
      'Sit upright with feet flat on the floor.',
      'Keep your eyes open and gaze gently at the screen.',
      'Do not move, speak, or use your phone.',
      'Let thoughts pass naturally — do not engage with them.',
    ],
    eyesClosed: false,
    description: 'Sit quietly with eyes open. Measures your resting brain state.',
  },
  {
    id: 'arithmetic',
    name: 'Mental Arithmetic Test',
    durationSec: 60,
    purpose: 'Measure cognitive load and focus under a continuous mental calculation task.',
    measures: 'Beta activity, stress response during focused work, attention stability.',
    instructions: [
      'A starting number will be shown on screen.',
      'Subtract 7 continuously — tap "– 7" after each step.',
      'Keep your eyes open and stay focused on the task.',
      'If you lose track, continue from the displayed number.',
    ],
    eyesClosed: false,
    description: 'Serial subtraction (−7). Measures focus and cognitive load.',
  },
  {
    id: 'stroop',
    name: 'Stroop Colour Test',
    durationSec: 60,
    purpose: 'Assess cognitive interference and attentional control under conflicting colour/word cues.',
    measures: 'Response to mental conflict, alertness, stress under cognitive interference.',
    instructions: [
      'Words will appear in coloured text (e.g. the word RED in blue ink).',
      'Tap the colour of the ink — not the word meaning.',
      'Respond as quickly and accurately as you can.',
      'Stay focused; the conflict is intentional.',
    ],
    eyesClosed: false,
    description: 'Name ink colours, not word meanings. Measures attentional control.',
  },
  {
    id: 'memory',
    name: 'Memory Recall Test',
    durationSec: 90,
    purpose: 'Measure working memory load and stress during encoding and recall.',
    measures: 'Theta/alpha changes during memory load, cognitive effort, stress under recall.',
    instructions: [
      'A short sequence of items will be shown briefly.',
      'Memorise them carefully.',
      'When prompted, type or select what you remember.',
      'Stay calm — accuracy matters more than speed.',
    ],
    eyesClosed: false,
    description: 'Encode and recall a short sequence. Measures working memory load.',
  },
  {
    id: 'timed',
    name: 'Timed Cognitive Challenge',
    durationSec: 60,
    purpose: 'Induce time pressure to measure acute stress response during rapid cognition.',
    measures: 'Peak stress score, beta elevation, recovery trajectory under pressure.',
    instructions: [
      'Same serial subtraction as Mental Arithmetic — but as fast as possible.',
      'Work at maximum speed; do not pause between steps.',
      'Correct mistakes immediately and keep going.',
      'The goal is to deliberately push your cognitive limits.',
    ],
    eyesClosed: false,
    description: 'Fast timed mental task. Measures acute stress under pressure.',
  },
  {
    id: 'recovery',
    name: 'Recovery Test',
    durationSec: 90,
    purpose: 'Measure how quickly your brain recovers toward calm after cognitive or stress load.',
    measures: 'Post-stress alpha recovery, beta/alpha ratio drop, return toward baseline.',
    instructions: [
      'Best done after a stress or cognitive test.',
      'Sit or lie comfortably and close your eyes when the timer starts.',
      'Follow the breathing guide: inhale 4 s → hold 2 s → exhale 6 s.',
      'Stay still until you hear the end sound.',
    ],
    eyesClosed: true,
    description: 'Guided breathing after stress. Measures recovery toward calm.',
  },
] as const

export type GeneralTestId = (typeof GENERAL_TESTS)[number]['id']

/** Legacy id aliases for older saved sessions */
export const LEGACY_TEST_IDS: Record<string, GeneralTestId> = {
  cognitive: 'arithmetic',
  stress: 'timed',
  relaxation: 'recovery',
  emotional: 'memory',
}

// Recommended tests per reason
export const REASON_RECOMMENDED_TESTS: Record<ReasonId, GeneralTestId[]> = {
  stressed: ['timed', 'recovery', 'resting'],
  'difficulty-relaxing': ['recovery', 'resting'],
  'easily-overwhelmed': ['timed', 'memory', 'recovery'],
  'check-stress': ['resting', 'timed'],
  'easily-distracted': ['stroop', 'arithmetic'],
  'trouble-concentrating': ['arithmetic', 'stroop'],
  'trouble-staying-awake': ['arithmetic', 'resting'],
  'feeling-sleepy': ['resting', 'arithmetic'],
  'easily-irritated': ['memory', 'timed', 'recovery'],
  curious: ['resting', 'arithmetic', 'stroop', 'memory', 'timed', 'recovery'],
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

export const BRAIN_STATE_LABELS: Record<BrainState, string> = {
  relaxed: 'Relaxed',
  focused: 'Focused',
  mentally_fatigued: 'Mentally Fatigued',
  highly_alert: 'Highly Alert',
}

export const BRAIN_STATE_EXPLANATIONS: Record<StressLevel, string> = {
  calm: 'Your brainwaves show a relaxed, calm state. Alpha activity is dominant, which is associated with relaxed focus and reduced stress. This is a good baseline to return to when you feel stressed.',
  moderate: 'Your brainwaves indicate a moderate level of alertness. You’re neither highly stressed nor fully relaxed. Short breaks, breathing exercises, or calming music can help shift you toward a calmer state.',
  stress: 'Your brainwaves suggest elevated stress or alertness. Beta activity is higher, which is common during focus, worry, or tension. We recommend the suggested calming music and a few minutes of rest to help your brain return to a calmer state.',
}

export type BaselineMetrics = {
  alpha: number
  beta: number
  theta: number
  betaAlphaRatio: number
  stressScore: number
  savedAt: number
}

// Firebase paths — firmware writes to eeg_stream/features/<deviceId>
const LIVE_PATH_PREFIX =
  typeof import.meta.env.VITE_FIREBASE_LIVE_PATH === 'string' && import.meta.env.VITE_FIREBASE_LIVE_PATH
    ? import.meta.env.VITE_FIREBASE_LIVE_PATH
    : 'eeg_stream/features'

export const DB_PATHS = {
  users: (uid: string) => `users/${uid}`,
  userProfile: (uid: string) => `users/${uid}/profile`,
  sessions: (uid: string) => `users/${uid}/sessions`,
  session: (uid: string, sessionId: string) => `users/${uid}/sessions/${sessionId}`,
  eegLiveRoot: () => LIVE_PATH_PREFIX,
  eegLive: (deviceId: string) => `${LIVE_PATH_PREFIX}/${deviceId}`,
  eegSessions: () => `eeg_stream/sessions`,
  devices: () => `devices`,
  musicSessions: (uid: string) => `users/${uid}/musicSessions`,
  generatedTracks: (uid: string) => `users/${uid}/generatedTracks`,
  adaptationEvents: (uid: string) => `users/${uid}/adaptationEvents`,
} as const

export function resolveTestId(id: string): GeneralTestId | null {
  if (GENERAL_TESTS.some((t) => t.id === id)) return id as GeneralTestId
  return LEGACY_TEST_IDS[id] ?? null
}

export function getTestById(id: string): AssessmentTest | undefined {
  const resolved = resolveTestId(id)
  return resolved ? GENERAL_TESTS.find((t) => t.id === resolved) : undefined
}
