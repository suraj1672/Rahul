import { generateNotes, midiBytesToObjectUrl, notesToMidiBytes, type MidiNote } from './midi'
import type { MusicParams } from './params'
import { generateAiMusicPrompt } from './prompt'
import type { MentalStateEstimate } from '@/lib/mentalState/types'

export type GeneratedTrack = {
  notes: MidiNote[]
  midiBytes: Uint8Array
  midiUrl: string
  params: MusicParams
  prompt: string
  provider: 'midi' | 'ai'
}

export interface MusicGenerationProvider {
  generate(params: MusicParams, state: MentalStateEstimate): Promise<GeneratedTrack>
}

export class MidiMusicProvider implements MusicGenerationProvider {
  async generate(params: MusicParams, state: MentalStateEstimate): Promise<GeneratedTrack> {
    const notes = generateNotes(params)
    const midiBytes = notesToMidiBytes(notes, params.tempo)
    return {
      notes,
      midiBytes,
      midiUrl: midiBytesToObjectUrl(midiBytes),
      params,
      prompt: generateAiMusicPrompt(state, params),
      provider: 'midi',
    }
  }
}

/** Future swap-in for MusicGen / Stable Audio / Magenta. */
export class AiMusicProvider implements MusicGenerationProvider {
  async generate(params: MusicParams, state: MentalStateEstimate): Promise<GeneratedTrack> {
    return new MidiMusicProvider().generate(params, state)
  }
}

let activeProvider: MusicGenerationProvider = new MidiMusicProvider()

export function setMusicProvider(provider: MusicGenerationProvider) {
  activeProvider = provider
}

export function getMusicProvider() {
  return activeProvider
}
