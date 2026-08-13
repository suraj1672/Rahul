import type { MusicParams } from './params'

export type MidiNote = {
  midi: number
  start: number
  duration: number
  velocity: number
  track: 'chord' | 'melody' | 'bass'
}

const NOTE_TO_MIDI: Record<string, number> = {
  C: 60, 'C#': 61, Db: 61, D: 62, 'D#': 63, Eb: 63, E: 64, F: 65,
  'F#': 66, Gb: 66, G: 67, 'G#': 68, Ab: 68, A: 69, 'A#': 70, Bb: 70, B: 71,
}

const SCALE_STEPS: Record<MusicParams['scale'], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
}

function chordMidi(name: string): number[] {
  const minor = name.endsWith('m') && !name.endsWith('maj')
  const rootName = name.replace('m', '').replace('#', '#')
  const root = NOTE_TO_MIDI[rootName] ?? NOTE_TO_MIDI[name[0]] ?? 60
  return minor ? [root, root + 3, root + 7] : [root, root + 4, root + 7]
}

export function generateNotes(params: MusicParams): MidiNote[] {
  const beat = 60 / params.tempo
  const notes: MidiNote[] = []
  const chords = params.chordProgression
  const bars = Math.max(4, Math.round(params.durationSeconds / (beat * 4)))
  const root = NOTE_TO_MIDI[params.key] ?? 60
  const scale = SCALE_STEPS[params.scale]

  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % chords.length]
    const tones = chordMidi(chord)
    const start = bar * beat * 4
    const hold = beat * 4 * params.noteLength * 0.7
    tones.forEach((midi, i) => {
      notes.push({
        midi: midi - 12,
        start,
        duration: hold,
        velocity: Math.round(48 + params.dynamics * 30 - i * 4),
        track: i === 0 ? 'bass' : 'chord',
      })
    })

    const melodyNotes = Math.round(2 + params.melodyDensity * 4)
    for (let i = 0; i < melodyNotes; i++) {
      const step = scale[i % scale.length]
      notes.push({
        midi: root + step + (i % 2 === 0 ? 12 : 0),
        start: start + i * beat * (params.rhythmIntensity > 0.2 ? 1 : 2),
        duration: beat * params.noteLength,
        velocity: Math.round(52 + params.brightness * 28),
        track: 'melody',
      })
    }
  }

  return notes
}

function writeVarLen(value: number, out: number[]) {
  let buffer = value & 0x7f
  while ((value >>= 7)) {
    buffer <<= 8
    buffer |= (value & 0x7f) | 0x80
  }
  while (true) {
    out.push(buffer & 0xff)
    if (buffer & 0x80) buffer >>= 8
    else break
  }
}

/** Encode a Type-0 MIDI file from generated notes. */
export function notesToMidiBytes(notes: MidiNote[], tempo: number): Uint8Array {
  const ticksPerBeat = 480
  const usec = Math.round(60_000_000 / tempo)
  const events: { tick: number; data: number[] }[] = []
  events.push({ tick: 0, data: [0xff, 0x51, 0x03, (usec >> 16) & 0xff, (usec >> 8) & 0xff, usec & 0xff] })

  for (const n of notes) {
    const on = Math.round((n.start * tempo / 60) * ticksPerBeat)
    const off = Math.round(((n.start + n.duration) * tempo / 60) * ticksPerBeat)
    events.push({ tick: on, data: [0x90, n.midi, Math.min(127, Math.max(1, n.velocity))] })
    events.push({ tick: off, data: [0x80, n.midi, 0] })
  }
  events.sort((a, b) => a.tick - b.tick)

  const track: number[] = []
  let last = 0
  for (const ev of events) {
    writeVarLen(ev.tick - last, track)
    track.push(...ev.data)
    last = ev.tick
  }
  track.push(0x00, 0xff, 0x2f, 0x00)

  const header = [
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x01,
    (ticksPerBeat >> 8) & 0xff, ticksPerBeat & 0xff,
  ]
  const th = [0x4d, 0x54, 0x72, 0x6b, (track.length >> 24) & 0xff, (track.length >> 16) & 0xff, (track.length >> 8) & 0xff, track.length & 0xff]
  return new Uint8Array([...header, ...th, ...track])
}

export function midiBytesToObjectUrl(bytes: Uint8Array): string {
  return URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' }))
}
