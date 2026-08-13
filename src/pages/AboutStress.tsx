import './AboutStress.css'

export default function AboutStress() {
  return (
    <div className="about-page">
      <h1>About Stress Score</h1>
      <p className="about-lead">
        How NeuroCalm turns EEG band power into a stress score — and what the numbers do and do not mean.
      </p>

      <section className="about-section">
        <h2>What EEG measures</h2>
        <p>
          Electroencephalography (EEG) records small electrical signals produced by groups of neurons near the scalp.
          NeuroCalm samples these signals from a forehead sensor, then analyses how power is distributed across frequency bands.
        </p>
      </section>

      <section className="about-section">
        <h2>Frequency bands</h2>
        <ul>
          <li><strong>Delta (0.5–4 Hz)</strong> — deep rest / sleep-related activity.</li>
          <li><strong>Theta (4–8 Hz)</strong> — drowsiness, memory load, mental fatigue.</li>
          <li><strong>Alpha (8–13 Hz)</strong> — relaxed wakefulness; often rises with eyes closed.</li>
          <li><strong>Beta (13–30 Hz)</strong> — active thinking, focus, alertness, tension.</li>
          <li><strong>Gamma (30–45 Hz)</strong> — high-frequency processing and binding of sensory information.</li>
        </ul>
      </section>

      <section className="about-section">
        <h2>FFT (Fast Fourier Transform)</h2>
        <p>
          The device collects short windows of raw EEG, then applies an FFT to estimate how much energy sits in each
          frequency band. Those band powers are normalised and streamed to Firebase at
          <code> eeg_stream/features/&lt;deviceId&gt;</code>.
        </p>
      </section>

      <section className="about-section">
        <h2>How baseline works</h2>
        <p>
          During initial calibration you complete 30 seconds eyes open and 30 seconds eyes closed.
          NeuroCalm averages alpha, beta, and theta from that window and stores:
        </p>
        <ul>
          <li>Baseline alpha, beta, theta</li>
          <li>Baseline beta/alpha ratio</li>
          <li>Baseline stress score</li>
        </ul>
        <p>
          Later sessions compare your current stress score to this personal baseline so change is relative to you,
          not a population average.
        </p>
      </section>

      <section className="about-section">
        <h2>How the stress score is computed</h2>
        <p>
          The firmware publishes a calm-oriented <code>stressIndex</code> from relative alpha and beta power
          (higher alpha relative to beta → calmer). NeuroCalm converts that into a 0–100 stress score where
          higher means more stressed:
        </p>
        <pre className="about-formula">stressScore = round((1 − stressIndex) × 100)</pre>
        <p>
          If only band powers are available, the same idea is applied using alpha / (alpha + beta).
          Dominant brain state (Relaxed, Focused, Mentally Fatigued, Highly Alert) is inferred from which bands
          are strongest in the live stream.
        </p>
      </section>

      <section className="about-section about-limitations">
        <h2>Limitations</h2>
        <p>
          <strong>This is not a medical diagnosis.</strong> NeuroCalm is an educational / wellness research tool.
          EEG consumer sensors are noisy, placement and movement affect readings, and stress is multi-factorial.
          Do not use these scores to diagnose, treat, or make clinical decisions. If you are concerned about your
          mental or physical health, consult a qualified professional.
        </p>
      </section>
    </div>
  )
}
