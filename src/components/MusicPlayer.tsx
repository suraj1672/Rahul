import { useState, useRef, useEffect } from 'react'
import './MusicPlayer.css'

type Song = { id: string; name: string; category: string }

// Placeholder: map song id to a royalty-free or your own URL. Replace with real tracks.
const SONG_URLS: Record<string, string> = {
  'evening-stillness': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'ocean-calm': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'gentle-mind-reset': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'deep-focus-flow': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
}

type Props = {
  suggestedSongs: Song[]
  autoPlay?: boolean
}

export default function MusicPlayer({ suggestedSongs, autoPlay = false }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const audioRef = useRef<HTMLAudioElement>(null)
  const current = suggestedSongs[currentIndex]
  const src = current ? SONG_URLS[current.id] : null

  useEffect(() => {
    if (!audioRef.current) return
    audioRef.current.volume = volume
  }, [volume])

  useEffect(() => {
    if (!autoPlay || !src) return
    setPlaying(true)
  }, [autoPlay, src])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    if (playing && src) el.play().catch(() => {})
    else el.pause()
  }, [playing, src])

  const togglePlay = () => {
    if (!src) return
    setPlaying((p) => !p)
  }

  const next = () => {
    setCurrentIndex((i) => (i + 1) % suggestedSongs.length)
    setPlaying(true)
  }

  const prev = () => {
    setCurrentIndex((i) => (i - 1 + suggestedSongs.length) % suggestedSongs.length)
    setPlaying(true)
  }

  if (suggestedSongs.length === 0) return null

  return (
    <div className="music-player">
      <audio
        ref={audioRef}
        src={src ?? undefined}
        onEnded={next}
        onError={() => setPlaying(false)}
      />
      <div className="music-info">
        <span className="music-title">{current?.name ?? '–'}</span>
        <span className="music-category">{current?.category ?? ''}</span>
      </div>
      <div className="music-controls">
        <button type="button" className="music-btn" onClick={prev} aria-label="Previous">⏮</button>
        <button
          type="button"
          className="music-btn music-btn-play"
          onClick={togglePlay}
          disabled={!src}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? '⏸' : '▶'}
        </button>
        <button type="button" className="music-btn" onClick={next} aria-label="Next">⏭</button>
      </div>
      <div className="music-volume">
        <label>
          <span className="sr-only">Volume</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      </div>
      <p className="music-note">Replace SONG_URLS in MusicPlayer with your calming tracks (e.g. Deep Focus Flow, Ocean Calm).</p>
    </div>
  )
}
