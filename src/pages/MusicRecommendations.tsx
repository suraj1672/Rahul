import { useMemo, useState } from 'react'
import { useUser } from '@/contexts/UserContext'
import { useUserSessions } from '@/hooks/useEegSessions'
import { SONGS_BY_STRESS, type StressLevel } from '@/lib/constants'
import MusicPlayer from '@/components/MusicPlayer'
import './MusicRecommendations.css'

export default function MusicRecommendations() {
  const { user } = useUser()
  const { sessions } = useUserSessions(user?.localId ?? null)
  const last = sessions[0]
  const inferred = (last?.finalStressLevel as StressLevel | undefined) ?? 'moderate'
  const [level, setLevel] = useState<StressLevel>(inferred)

  const songs = useMemo(() => SONGS_BY_STRESS[level], [level])

  return (
    <div className="music-page">
      <h1>Music Recommendations</h1>
      <p className="music-intro">
        Calming tracks matched to your stress level. After a test, suggestions also appear on the results page.
      </p>

      <div className="music-level-tabs">
        {(['calm', 'moderate', 'stress'] as StressLevel[]).map((l) => (
          <button
            key={l}
            type="button"
            className={`music-level-tab ${level === l ? 'active' : ''}`}
            onClick={() => setLevel(l)}
          >
            {l === 'calm' ? 'Calm' : l === 'moderate' ? 'Moderate' : 'Elevated stress'}
          </button>
        ))}
      </div>

      {last && (
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Last session level: <strong>{last.finalStressLevel}</strong>
          {last.recommendedMusic?.length ? ` · suggested ${last.recommendedMusic.join(', ')}` : ''}
        </p>
      )}

      <MusicPlayer suggestedSongs={songs} />

      <ul className="music-song-list">
        {songs.map((s) => (
          <li key={s.id}>
            <strong>{s.name}</strong>
            <span>{s.category}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
