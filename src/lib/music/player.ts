import type { MidiNote } from './midi'
import type { MusicParams } from './params'

type ActiveOsc = { osc: OscillatorNode; gain: GainNode }

export class AdaptiveMusicPlayer {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private actives: ActiveOsc[] = []
  private timer: number | null = null
  playing = false
  volume = 0.55

  private ensure() {
    if (this.ctx) return
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = this.volume
    master.connect(ctx.destination)
    this.ctx = ctx
    this.master = master
  }

  setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v))
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05)
  }

  async play(notes: MidiNote[], params: MusicParams) {
    this.stop()
    this.ensure()
    if (!this.ctx || !this.master) return
    if (this.ctx.state === 'suspended') await this.ctx.resume()
    this.playing = true
    const startAt = this.ctx.currentTime + 0.05
    const wave: OscillatorType = params.instrument.includes('flute')
      ? 'sine'
      : params.instrument.includes('acoustic')
        ? 'triangle'
        : 'sine'

    for (const n of notes) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = n.track === 'bass' ? 'triangle' : n.track === 'melody' ? wave : 'sine'
      osc.frequency.value = 440 * 2 ** ((n.midi - 69) / 12)
      const peak = (n.velocity / 127) * params.dynamics * (n.track === 'melody' ? 0.22 : 0.12)
      const t0 = startAt + n.start
      const t1 = t0 + n.duration
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t0 + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, t1)
      osc.connect(gain)
      gain.connect(this.master)
      osc.start(t0)
      osc.stop(t1 + 0.02)
      this.actives.push({ osc, gain })
    }
  }

  stop() {
    for (const a of this.actives) {
      try { a.osc.stop() } catch { /* already stopped */ }
      try { a.osc.disconnect(); a.gain.disconnect() } catch { /* ignore */ }
    }
    this.actives = []
    this.playing = false
    if (this.timer != null) window.clearTimeout(this.timer)
    this.timer = null
  }
}

export const adaptivePlayer = new AdaptiveMusicPlayer()
