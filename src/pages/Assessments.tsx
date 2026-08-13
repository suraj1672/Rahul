import { Link } from 'react-router-dom'
import { GENERAL_TESTS, REASON_RECOMMENDED_TESTS } from '@/lib/constants'
import type { ReasonId } from '@/lib/constants'
import { useUser } from '@/contexts/UserContext'
import './Assessments.css'

export default function Assessments() {
  const { user } = useUser()
  const reason = (user?.reason ?? 'curious') as ReasonId
  const recommended = new Set(REASON_RECOMMENDED_TESTS[reason] ?? [])

  return (
    <div className="assessments-page">
      <h1>Assessment Tests</h1>
      <p className="assessments-intro">
        Test library with purpose, duration, what each test measures, and instructions.
      </p>

      <p className="section-title">Recommended</p>
      <div className="assess-grid">
        {GENERAL_TESTS.filter((t) => recommended.has(t.id)).map((t) => (
          <article key={t.id} className="assess-card recommended">
            <header>
              <h2>{t.name}</h2>
              <span className="assess-dur">{t.durationSec}s</span>
            </header>
            <p><strong>Purpose:</strong> {t.purpose}</p>
            <p><strong>What it measures:</strong> {t.measures}</p>
            <div>
              <strong>Instructions</strong>
              <ol>
                {t.instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
            <Link to={`/test/${t.id}`} className="btn btn-primary">Start</Link>
          </article>
        ))}
      </div>

      <p className="section-title" style={{ marginTop: '2rem' }}>Test Library</p>
      <div className="assess-grid">
        {GENERAL_TESTS.map((t) => (
          <article key={t.id} className="assess-card">
            <header>
              <h2>{t.name}</h2>
              <span className="assess-dur">{t.durationSec}s estimated</span>
            </header>
            <p><strong>Purpose:</strong> {t.purpose}</p>
            <p><strong>What it measures:</strong> {t.measures}</p>
            <div>
              <strong>Instructions</strong>
              <ol>
                {t.instructions.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
            <Link to={`/test/${t.id}`} className="btn btn-primary">Start</Link>
          </article>
        ))}
      </div>
    </div>
  )
}
