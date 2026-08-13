import type { StressCategory } from '@/config/stressConfig'
import { MUSIC_CONFIG } from '@/config/musicConfig'
import type { MentalStateEstimate } from '@/lib/mentalState/types'

export type MusicParams = {
  tempo: number
  key: string
  scale: 'major' | 'minor' | 'dorian'
  chordProgression: string[]
  instrument: string
  secondaryInstrument: string
  rhythmIntensity: number
  brightness: number
  reverb: number
  energy: 'low' | 'medium' | 'high'
  melodyDensity: number
  noteLength: number
  percussionLevel: number
  dynamics: number
  durationSeconds: number
}

export type MusicPreference = {
  preferredInstrument?: string
  lastParams?: MusicParams
}

const PROGRESSIONS: Record<string, string[][]> = {
  C: [['C', 'Am', 'F', 'G'], ['C', 'G', 'Am', 'F'], ['C', 'F', 'Am', 'G']],
  D: [['D', 'Bm', 'G', 'A'], ['D', 'A', 'Bm', 'G']],
  E: [['E', 'C#m', 'A', 'B'], ['E', 'A', 'B', 'E']],
  F: [['F', 'Dm', 'Bb', 'C'], ['F', 'C', 'Dm', 'Bb']],
  G: [['G', 'Em', 'C', 'D'], ['G', 'D', 'Em', 'C']],
  A: [['A', 'F#m', 'D', 'E'], ['A', 'E', 'F#m', 'D']],
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function pick<T>(arr: T[], seed: number) {
  return arr[Math.abs(Math.round(seed)) % arr.length]
}

export function generateMusicParams(
  state: MentalStateEstimate,
  prefs: MusicPreference = {},
  durationSeconds = MUSIC_CONFIG.segmentSec
): MusicParams {
  const category: StressCategory = state.stressCategory
  const last = prefs.lastParams
  const key = last?.key ?? pick(Object.keys(PROGRESSIONS), state.stressScore)
  const chords = pick(PROGRESSIONS[key] ?? PROGRESSIONS.C, state.relaxationScore)

  let tempo = 68
  let instrument = prefs.preferredInstrument ?? 'soft piano'
  let secondary = 'ambient strings'
  let rhythm = 0.2
  let brightness = 0.35
  let reverb = 0.7
  let energy: MusicParams['energy'] = 'low'
  let scale: MusicParams['scale'] = 'major'
  let melodyDensity = 0.35
  let noteLength = 1.4
  let percussion = 0.05
  let dynamics = 0.4

  if (category === 'very_high') {
    tempo = 60
    instrument = prefs.preferredInstrument ?? 'soft piano'
    secondary = 'warm pads'
    rhythm = 0.08
    brightness = 0.22
    reverb = 0.82
    energy = 'low'
    scale = 'major'
    melodyDensity = 0.2
    noteLength = 1.8
    percussion = 0
    dynamics = 0.28
  } else if (category === 'high') {
    tempo = 68
    instrument = prefs.preferredInstrument ?? 'soft piano'
    secondary = 'gentle flute'
    rhythm = 0.16
    brightness = 0.32
    reverb = 0.72
    energy = 'low'
    scale = 'dorian'
    melodyDensity = 0.3
    noteLength = 1.5
    percussion = 0.04
    dynamics = 0.36
  } else if (category === 'mild') {
    tempo = 80
    instrument = prefs.preferredInstrument ?? 'warm acoustic'
    secondary = 'light pads'
    rhythm = 0.28
    brightness = 0.48
    reverb = 0.5
    energy = 'medium'
    scale = 'major'
    melodyDensity = 0.45
    noteLength = 1.1
    percussion = 0.12
    dynamics = 0.5
  } else {
    tempo = last?.tempo ?? 76
    instrument = last?.instrument ?? prefs.preferredInstrument ?? 'soft piano'
    secondary = last?.secondaryInstrument ?? 'ambient strings'
    rhythm = 0.24
    brightness = 0.45
    reverb = 0.55
    energy = 'medium'
    scale = last?.scale ?? 'major'
    melodyDensity = 0.4
    noteLength = 1.2
    percussion = 0.08
    dynamics = 0.45
  }

  if (last && category === 'relaxed') {
    tempo = clamp(last.tempo + 2, 60, 90)
    brightness = clamp(last.brightness + 0.04, 0.2, 0.7)
  }

  return {
    tempo,
    key,
    scale,
    chordProgression: chords,
    instrument,
    secondaryInstrument: secondary,
    rhythmIntensity: rhythm,
    brightness,
    reverb,
    energy,
    melodyDensity,
    noteLength,
    percussionLevel: percussion,
    dynamics,
    durationSeconds,
  }
}
