import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Landing.css'

type Feature = {
  icon: React.ReactNode
  title: string
  body: string
  accent: string
}

const BrainIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <path d="M16 10c-4 0-7 3-7 7v2c-2 1-3 3-3 5s1 4 3 5v2c0 4 3 7 7 7h2v-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M32 10c4 0 7 3 7 7v2c2 1 3 3 3 5s-1 4-3 5v2c0 4-3 7-7 7h-2v-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M24 8v32" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="14" cy="22" r="1.5" fill="currentColor" />
    <circle cx="34" cy="22" r="1.5" fill="currentColor" />
  </svg>
)

const WaveIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <path d="M2 24 C8 12, 14 36, 20 24 S32 12, 38 24 S44 36, 46 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    <path d="M2 30 C8 18, 14 42, 20 30 S32 18, 38 30 S44 42, 46 30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.5" />
  </svg>
)

const MusicIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <path d="M18 34V12l20-4v22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx="14" cy="36" r="4" stroke="currentColor" strokeWidth="2.2" fill="currentColor" fillOpacity="0.2" />
    <circle cx="34" cy="32" r="4" stroke="currentColor" strokeWidth="2.2" fill="currentColor" fillOpacity="0.2" />
  </svg>
)

const ChartIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <path d="M6 38V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M6 38h36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M10 30l8-10 8 5 10-14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx="36" cy="11" r="2" fill="currentColor" />
  </svg>
)

const BoltIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <path d="M26 4L8 28h12L18 44l18-24H24z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.15" />
  </svg>
)

const TargetIcon = () => (
  <svg viewBox="0 0 48 48" fill="none">
    <circle cx="24" cy="24" r="18" stroke="currentColor" strokeWidth="2" fill="none" />
    <circle cx="24" cy="24" r="11" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.7" />
    <circle cx="24" cy="24" r="4" fill="currentColor" />
  </svg>
)

const FEATURES: Feature[] = [
  { icon: <BoltIcon />,   title: 'Real-time EEG streaming',   body: 'ESP32 + NodeMCU firmware push live band-power readings straight to Firebase — no delays, no desktop apps.', accent: '#0ea5e9' },
  { icon: <BrainIcon />,  title: 'Alpha / Beta stress index', body: 'We compute the alpha-to-beta ratio from your raw EEG bands to classify your state as calm, moderate, or stressed.', accent: '#a78bfa' },
  { icon: <WaveIcon />,   title: 'Five guided tests',         body: 'Resting, relaxation, cognitive, stress, and emotional response — each with visual guidance built for the brain.', accent: '#5eead4' },
  { icon: <MusicIcon />,  title: 'Adaptive calming music',    body: 'High stress? We automatically suggest alpha-wave ambient tracks tuned to help your brain return to calm.', accent: '#ec4899' },
  { icon: <ChartIcon />,  title: 'Beautiful live dashboard',  body: 'Per-device live values, stress curves, and session history — see your brain activity as it unfolds.', accent: '#f59e0b' },
  { icon: <TargetIcon />, title: 'Personalised recommendations', body: 'Tell us why you came — we recommend the tests most likely to reveal your patterns of stress and focus.', accent: '#22c55e' },
]

const STEPS = [
  { num: '01', title: 'Tell us about you',     body: 'Share your name and what brought you here — we tailor recommended tests to your goals.' },
  { num: '02', title: 'Connect your headband', body: 'Auto-discover your ESP32/NodeMCU via Firebase and verify signal quality in seconds.' },
  { num: '03', title: 'Run a baseline',        body: 'A 60-second eyes-open / eyes-closed calibration records your resting brain signature.' },
  { num: '04', title: 'Take a guided test',    body: 'Pick a test. Follow the on-screen visuals. We capture live EEG throughout.' },
  { num: '05', title: 'See your brain state',  body: 'Stress curves, classification, explanation, and curated music — all in one view.' },
]

export default function Landing() {
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(0)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const onCta = () => navigate('/signup')

  return (
    <div className="landing">
      {/* ── Animated background layers ─────────────────────────── */}
      <div className="landing-bg" aria-hidden="true">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
        <div className="grid-overlay" />
      </div>

      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className={`landing-nav ${scrolled > 10 ? 'scrolled' : ''}`}>
        <a href="#top" className="landing-brand">
          <span className="brand-mark">⬡</span>
          <span>NeuroCalm</span>
        </a>
        <div className="landing-nav-links">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#tests">Tests</a>
        </div>
        <button type="button" className="btn btn-primary landing-nav-cta" onClick={onCta}>
          Get started →
        </button>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section id="top" className="landing-hero">
        <div className="landing-hero-copy stagger">
          <span className="hero-badge">
            <span className="hero-badge-dot" />
            EEG · Real-time · ESP32
          </span>
          <h1 className="hero-title">
            See your <span className="gradient-text-sunset">brain&nbsp;waves</span>.
            <br />
            Feel your stress <span className="gradient-text">melt away</span>.
          </h1>
          <p className="hero-sub">
            NeuroCalm reads alpha and beta band power from a DIY EEG headband, classifies
            your stress state in real-time, and responds with calming music tuned to your brain.
          </p>
          <div className="hero-ctas">
            <button type="button" className="btn btn-primary hero-cta" onClick={onCta}>
              Start your first test
              <span className="hero-cta-arrow">→</span>
            </button>
            <a href="#features" className="btn btn-ghost hero-cta">
              Explore features
            </a>
          </div>

          <div className="hero-stats">
            <div className="hero-stat">
              <p className="hero-stat-num">5</p>
              <p className="hero-stat-label">Guided tests</p>
            </div>
            <div className="hero-stat">
              <p className="hero-stat-num">60s</p>
              <p className="hero-stat-label">Per session</p>
            </div>
            <div className="hero-stat">
              <p className="hero-stat-num">3</p>
              <p className="hero-stat-label">Brain states</p>
            </div>
            <div className="hero-stat">
              <p className="hero-stat-num">∞</p>
              <p className="hero-stat-label">Insights</p>
            </div>
          </div>
        </div>

        {/* Brain visual */}
        <div className="landing-hero-visual">
          <div className="brain-scene">
            <div className="brain-ring ring-1" />
            <div className="brain-ring ring-2" />
            <div className="brain-ring ring-3" />
            <svg viewBox="0 0 200 200" className="brain-svg">
              <defs>
                <linearGradient id="brainGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%"  stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
              <g transform="translate(100 100)">
                <path
                  d="M-60 -10 C-60 -45 -25 -60 0 -45 C25 -60 60 -45 60 -10 C60 25 35 55 0 55 C-35 55 -60 25 -60 -10 Z"
                  stroke="url(#brainGrad)"
                  strokeWidth="2.5"
                  fill="rgba(14,165,233,0.05)"
                />
                <path d="M0 -50 C5 -30 -5 -10 0 10 C5 30 -5 40 0 55" stroke="url(#brainGrad)" strokeWidth="1.8" fill="none" opacity="0.7" />
                <path d="M-40 -20 C-25 -15 -20 0 -30 15 C-35 25 -25 35 -10 30" stroke="url(#brainGrad)" strokeWidth="1.5" fill="none" opacity="0.5" />
                <path d="M40 -20 C25 -15 20 0 30 15 C35 25 25 35 10 30" stroke="url(#brainGrad)" strokeWidth="1.5" fill="none" opacity="0.5" />
              </g>
            </svg>

            {/* Floating wave chips */}
            <div className="wave-chip chip-alpha">
              <span className="chip-label">α</span>
              <span className="chip-value">7.4 Hz</span>
            </div>
            <div className="wave-chip chip-beta">
              <span className="chip-label">β</span>
              <span className="chip-value">18.2 Hz</span>
            </div>
            <div className="wave-chip chip-state">
              <span className="chip-dot" />
              <span>Calm</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────── */}
      <section id="features" className="landing-section">
        <div className="section-head stagger">
          <p className="section-eyebrow">Features</p>
          <h2 className="section-title">Everything you need to <span className="gradient-text">understand your brain</span></h2>
          <p className="section-sub">
            A complete hardware-to-dashboard pipeline — firmware, Firebase, real-time UI,
            and an adaptive music engine all stitched together.
          </p>
        </div>

        <div className="feature-grid stagger">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature-card">
              <div className="feature-card-icon" style={{ color: f.accent }}>
                {f.icon}
                <span className="feature-card-glow" style={{ background: f.accent }} />
              </div>
              <h3 className="feature-card-title">{f.title}</h3>
              <p className="feature-card-body">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────── */}
      <section id="how" className="landing-section">
        <div className="section-head stagger">
          <p className="section-eyebrow">How it works</p>
          <h2 className="section-title">From headband to insight in <span className="gradient-text-warm">five steps</span></h2>
        </div>

        <div className="step-list stagger">
          {STEPS.map((s) => (
            <div key={s.num} className="step-row">
              <div className="step-num">{s.num}</div>
              <div className="step-body">
                <h3 className="step-title">{s.title}</h3>
                <p className="step-text">{s.body}</p>
              </div>
              <div className="step-connector" />
            </div>
          ))}
        </div>
      </section>

      {/* ── Tests preview ────────────────────────────────────── */}
      <section id="tests" className="landing-section">
        <div className="section-head stagger">
          <p className="section-eyebrow">Guided tests</p>
          <h2 className="section-title">Five ways to <span className="gradient-text">map your mind</span></h2>
          <p className="section-sub">Each test pairs a specific cognitive state with a visual guide built to help you stay in it.</p>
        </div>

        <div className="test-preview-grid stagger">
          <div className="test-preview test-preview-rest">
            <p className="test-preview-tag">60 s · eyes open</p>
            <h3>Resting</h3>
            <p>Baseline brain activity when the mind is quiet.</p>
          </div>
          <div className="test-preview test-preview-relax">
            <p className="test-preview-tag">60 s · eyes closed</p>
            <h3>Relaxation</h3>
            <p>Guided 4-2-6 breathing for parasympathetic response.</p>
          </div>
          <div className="test-preview test-preview-cog">
            <p className="test-preview-tag">60 s · focus</p>
            <h3>Cognitive</h3>
            <p>Serial subtraction to measure sustained concentration.</p>
          </div>
          <div className="test-preview test-preview-stress">
            <p className="test-preview-tag">60 s · time pressure</p>
            <h3>Stress</h3>
            <p>Same task, maximum speed — push your cognitive limits.</p>
          </div>
          <div className="test-preview test-preview-emotion">
            <p className="test-preview-tag">60 s · eyes closed</p>
            <h3>Emotional</h3>
            <p>Vivid positive imagery to capture emotional regulation.</p>
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="landing-cta">
        <div className="landing-cta-inner scale-in">
          <h2>Ready to meet your <span className="gradient-text-sunset">brain</span>?</h2>
          <p>Takes two minutes to set up. Your first test is 60 seconds away.</p>
          <button type="button" className="btn btn-primary hero-cta" onClick={onCta}>
            Get started — it's free
            <span className="hero-cta-arrow">→</span>
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <p>NeuroCalm · Built with ESP32, Firebase, and a whole lot of alpha waves.</p>
      </footer>
    </div>
  )
}
