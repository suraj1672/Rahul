import type { MentalStateEstimate } from '@/lib/mentalState/types'
import { STRESS_CATEGORY_LABELS } from '@/config/stressConfig'
import type { MusicParams } from './params'

export function generateAiMusicPrompt(state: MentalStateEstimate, params: MusicParams): string {
  return [
    `Generate a ${params.durationSeconds}-second instrumental relaxation track.`,
    'User state:',
    `${STRESS_CATEGORY_LABELS[state.stressCategory]}, arousal ${state.arousal} and relaxation ${state.relaxationScore}.`,
    'Music properties:',
    `${params.tempo} BPM`,
    `${params.key} ${params.scale}`,
    params.instrument,
    params.secondaryInstrument,
    params.percussionLevel < 0.08 ? 'Minimal percussion' : 'Light percussion',
    'Smooth chord transitions',
    'Long sustained notes',
    `Brightness ${params.brightness}`,
    `Reverb ${params.reverb}`,
    'Avoid:',
    'Vocals',
    'Sudden loud sounds',
    'Heavy bass',
    'Fast percussion',
    'Abrupt transitions',
  ].join('\n')
}
