import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MUSIC_CONFIG } from '@/config/musicConfig'
import { STRESS_CATEGORY_LABELS } from '@/config/stressConfig'
import type { BaselineMetrics } from '@/lib/constants'
import { adaptParams, decideAdaptation, type AdaptationEvent } from '@/lib/adaptive/rules'
import { extractFeatures } from '@/lib/eeg/features'
import { toEegSample, type EegSample } from '@/lib/eeg/model'
import { preprocessBandSample, rollingAverage } from '@/lib/eeg/preprocess'
import { createSimulatedSample } from '@/lib/eeg/simulate'
import { estimateMentalState } from '@/lib/mentalState/ruleBased'
import type { MentalStateEstimate } from '@/lib/mentalState/types'
import { getMusicProvider } from '@/lib/music/adapter'
import type { GeneratedTrack } from '@/lib/music/adapter'
import { generateMusicParams, type MusicParams } from '@/lib/music/params'
import { adaptivePlayer } from '@/lib/music/player'
import type { EegReading } from '@/hooks/useEegLive'

export type AdaptivePhase = 'idle' | 'baseline' | 'playing' | 'paused' | 'done'

export type AdaptiveSnapshot = {
  phase: AdaptivePhase
  elapsedSec: number
  trackNumber: number
  state: MentalStateEstimate | null
  params: MusicParams | null
  reason: AdaptationEvent['reason'] | null
  initialStress: number | null
  currentStress: number | null
  duringStress: number | null
  reductionPct: number | null
  outcome: 'improved' | 'unchanged' | 'worsened' | null
  events: AdaptationEvent[]
  tracks: GeneratedTrack[]
  stressHistory: { t: number; score: number }[]
  bestTempo: number | null
  bestInstrument: string | null
  prompt: string | null
}

const empty: AdaptiveSnapshot = {
  phase: 'idle',
  elapsedSec: 0,
  trackNumber: 0,
  state: null,
  params: null,
  reason: null,
  initialStress: null,
  currentStress: null,
  duringStress: null,
  reductionPct: null,
  outcome: null,
  events: [],
  tracks: [],
  stressHistory: [],
  bestTempo: null,
  bestInstrument: null,
  prompt: null,
}

export function useAdaptiveSession(opts: {
  live: EegReading | null
  baseline: BaselineMetrics | null
  simulate: boolean
}) {
  const [snap, setSnap] = useState<AdaptiveSnapshot>(empty)
  const [volume, setVolume] = useState<number>(MUSIC_CONFIG.defaultVolume)
  const processed = useRef<EegSample[]>([])
  const safest = useRef<MusicParams | null>(null)
  const lowestStress = useRef<number>(100)
  const tick = useRef<number | null>(null)
  const startedAt = useRef(0)
  const lastEval = useRef(0)
  const lastSegment = useRef(0)
  const towardCalm = useRef(0)
  const snapRef = useRef(snap)
  const liveRef = useRef(opts.live)
  snapRef.current = snap
  liveRef.current = opts.live

  const ingest = useCallback((reading: EegReading | null, simT?: number) => {
    const raw = opts.simulate
      ? createSimulatedSample(simT ?? Date.now(), towardCalm.current)
      : toEegSample(reading)
    if (!raw) return null
    const clean = preprocessBandSample(raw, processed.current)
    processed.current = [...processed.current.slice(-80), clean]
    const rolled = rollingAverage(processed.current) ?? clean
    const features = extractFeatures(rolled, processed.current, opts.baseline)
    return estimateMentalState(features, opts.baseline, processed.current.length)
  }, [opts.baseline, opts.simulate])

  const playSegment = useCallback(async (state: MentalStateEstimate, params: MusicParams) => {
    const track = await getMusicProvider().generate(params, state)
    await adaptivePlayer.play(track.notes, params)
    setSnap((s) => ({
      ...s,
      params,
      trackNumber: s.trackNumber + 1,
      tracks: [...s.tracks, track],
      prompt: track.prompt,
    }))
  }, [])

  const stopTimers = () => {
    if (tick.current != null) window.clearInterval(tick.current)
    tick.current = null
  }

  const finish = useCallback(() => {
    stopTimers()
    adaptivePlayer.stop()
    setSnap((s) => {
      const initial = s.initialStress ?? s.currentStress ?? 0
      const final = s.currentStress ?? initial
      const reduction = initial > 0 ? ((initial - final) / initial) * 100 : 0
      const outcome = reduction >= 5 ? 'improved' : reduction <= -5 ? 'worsened' : 'unchanged'
      return {
        ...s,
        phase: 'done',
        reductionPct: Math.round(reduction * 10) / 10,
        outcome,
      }
    })
  }, [])

  const start = useCallback(async () => {
    processed.current = []
    safest.current = null
    lowestStress.current = 100
    towardCalm.current = 0
    startedAt.current = Date.now()
    lastEval.current = 0
    lastSegment.current = 0
    setSnap({ ...empty, phase: 'baseline' })
    adaptivePlayer.setVolume(volume)

    tick.current = window.setInterval(async () => {
      const elapsed = Math.round((Date.now() - startedAt.current) / 1000)
      const state = ingest(liveRef.current, Date.now())
      if (!state) {
        setSnap((s) => ({ ...s, elapsedSec: elapsed }))
        return
      }
      const score = state.stressScore
      setSnap((s) => ({
        ...s,
        elapsedSec: elapsed,
        state,
        currentStress: score,
        stressHistory: [...s.stressHistory.slice(-80), { t: elapsed, score }],
      }))

      const current = snapRef.current
      if (current.phase === 'baseline' && elapsed >= MUSIC_CONFIG.baselineWindowSec) {
        const params = generateMusicParams(state)
        safest.current = params
        lowestStress.current = score
        lastSegment.current = elapsed
        lastEval.current = elapsed
        towardCalm.current = 0.15
        setSnap((s) => ({
          ...s,
          phase: 'playing',
          initialStress: score,
          duringStress: score,
          params,
        }))
        await playSegment(state, params)
        return
      }

      if (current.phase === 'playing') {
        if (score < lowestStress.current && current.params) {
          lowestStress.current = score
          safest.current = current.params
          setSnap((s) => ({ ...s, bestTempo: current.params?.tempo ?? null, bestInstrument: current.params?.instrument ?? null }))
        }
        if (elapsed - lastEval.current >= MUSIC_CONFIG.evaluationIntervalSec && current.params && current.currentStress != null) {
          lastEval.current = elapsed
          const reason = decideAdaptation(current.duringStress ?? current.initialStress ?? score, score)
          const { next, event } = adaptParams(current.params, reason, safest.current ?? undefined)
          towardCalm.current += reason === 'stress_decreased' ? 0.12 : reason === 'stress_increased' ? -0.05 : 0.04
          setSnap((s) => ({
            ...s,
            reason: event.reason,
            duringStress: score,
            events: [...s.events, event],
            params: next,
          }))
        }
        if (elapsed - lastSegment.current >= MUSIC_CONFIG.segmentSec && current.params) {
          lastSegment.current = elapsed
          const nextParams = snapRef.current.params ?? current.params
          await playSegment(state, nextParams)
        }
        if (elapsed >= MUSIC_CONFIG.totalSessionSec) finish()
      }
    }, 1000)
  }, [finish, ingest, playSegment, volume])

  const pause = useCallback(() => {
    adaptivePlayer.stop()
    setSnap((s) => ({ ...s, phase: 'paused' }))
  }, [])

  const resume = useCallback(async () => {
    const s = snapRef.current
    if (s.params && s.state) await playSegment(s.state, s.params)
    setSnap((prev) => ({ ...prev, phase: 'playing' }))
  }, [playSegment])

  const stop = useCallback(() => {
    finish()
  }, [finish])

  const regenerate = useCallback(async () => {
    const s = snapRef.current
    if (!s.state) return
    const params = generateMusicParams(s.state, { lastParams: s.params ?? undefined })
    setSnap((prev) => ({ ...prev, params, reason: 'stress_unchanged' }))
    await playSegment(s.state, params)
  }, [playSegment])

  const reset = useCallback(() => {
    stopTimers()
    adaptivePlayer.stop()
    setSnap(empty)
  }, [])

  useEffect(() => {
    adaptivePlayer.setVolume(volume)
  }, [volume])

  useEffect(() => () => {
    stopTimers()
    adaptivePlayer.stop()
  }, [])

  const liveState = useMemo(() => ingest(opts.live, Date.now()), [ingest, opts.live])

  return {
    snap,
    liveState,
    volume,
    setVolume,
    start,
    pause,
    resume,
    stop,
    regenerate,
    reset,
    categoryLabel: liveState ? STRESS_CATEGORY_LABELS[liveState.stressCategory] : '–',
  }
}
