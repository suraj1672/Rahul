import type { MusicParams } from '@/lib/music/params'

export type AdaptationReason = 'stress_decreased' | 'stress_unchanged' | 'stress_increased'

export type AdaptationEvent = {
  reason: AdaptationReason
  previousTempo: number
  newTempo: number
  previousInstrument: string
  newInstrument: string
  timestamp: number
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function decideAdaptation(previous: number, current: number): AdaptationReason {
  const delta = current - previous
  if (delta <= -3) return 'stress_decreased'
  if (delta >= 4) return 'stress_increased'
  return 'stress_unchanged'
}

export function adaptParams(params: MusicParams, reason: AdaptationReason, safest?: MusicParams): { next: MusicParams; event: AdaptationEvent } {
  let next: MusicParams = { ...params, chordProgression: [...params.chordProgression] }

  if (reason === 'stress_decreased') {
    next = {
      ...next,
      tempo: clamp(params.tempo + 1, 55, 92),
      brightness: clamp(params.brightness + 0.02, 0.15, 0.7),
    }
  } else if (reason === 'stress_unchanged') {
    next = {
      ...next,
      tempo: clamp(params.tempo - 5, 55, 90),
      percussionLevel: clamp(params.percussionLevel - 0.05, 0, 0.2),
      noteLength: clamp(params.noteLength + 0.15, 0.8, 2.2),
      reverb: clamp(params.reverb + 0.05, 0.3, 0.9),
      chordProgression: params.chordProgression.slice(0, 3).length ? params.chordProgression.slice(0, 3) : params.chordProgression,
    }
  } else {
    const safe = safest ?? params
    next = {
      ...safe,
      tempo: clamp(Math.min(params.tempo, safe.tempo, 68), 55, 75),
      instrument: 'soft piano',
      secondaryInstrument: 'warm pads',
      percussionLevel: 0,
      brightness: clamp(Math.min(params.brightness, 0.28), 0.15, 0.4),
      reverb: clamp(Math.max(params.reverb, 0.75), 0.5, 0.9),
      noteLength: clamp(Math.max(params.noteLength, 1.6), 1, 2.2),
      energy: 'low',
      melodyDensity: 0.22,
    }
  }

  return {
    next,
    event: {
      reason,
      previousTempo: params.tempo,
      newTempo: next.tempo,
      previousInstrument: params.instrument,
      newInstrument: next.instrument,
      timestamp: Date.now(),
    },
  }
}
