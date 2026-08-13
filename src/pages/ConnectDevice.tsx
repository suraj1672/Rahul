import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import { DB_PATHS } from '@/lib/constants'
import './ConnectDevice.css'

const CONNECT_STEPS = [
  'Turn on your NeuroCalm device (ESP32 / NodeMCU) and connect it to Wi-Fi.',
  'Confirm the firmware is running (serial monitor should show "Firebase ready").',
  'Select or enter your Device ID — IDs are discovered from Firebase.',
  'Verify live data appears from eeg_stream/features/<deviceId>.',
]

const ELECTRODE_GUIDE = [
  { title: 'Forehead sensor', detail: 'Place the primary electrode firmly on the forehead, centered above the eyebrows. Skin should be clean and dry.' },
  { title: 'Reference / ground', detail: 'Clip the reference electrode to an earlobe or place it on the mastoid (bone behind the ear).' },
  { title: 'Cable routing', detail: 'Keep cables away from power adapters and phones to reduce noise.' },
  { title: 'Fit check', detail: 'The headband should be snug but comfortable. Poor contact shows as weak or unstable signal quality.' },
]

const TROUBLESHOOTING = [
  { q: 'No devices appear', a: 'Confirm the ESP32 is online and writing to Firebase. Check Wi-Fi credentials and that DEVICE_ID is set in firmware.' },
  { q: 'Path has no data', a: 'Firmware must write to eeg_stream/features/<DEVICE_ID>. Reboot the device after flashing.' },
  { q: 'Weak / unstable signal', a: 'Re-seat forehead and reference electrodes. Clean skin, tighten the headband, and stay still for a few seconds.' },
  { q: 'Firebase errors', a: 'Verify VITE_FIREBASE_* env values match your project, and that Realtime Database rules allow read access for this path.' },
]

export default function ConnectDevice() {
  const { setDeviceConnected, selectedDeviceId, setSelectedDeviceId } = useUser()
  const navigate = useNavigate()
  const { devices } = useDevices()
  const [deviceId, setDeviceId] = useState(selectedDeviceId || devices[0]?.id || '')
  const [manualId, setManualId] = useState('')
  const [showGuide, setShowGuide] = useState(false)
  const [showTrouble, setShowTrouble] = useState(false)
  const activeId = deviceId || manualId.trim()

  const { data: liveData, error, hasSignal, connected } = useEegLive(activeId || null)

  const connectionQuality = !activeId
    ? 'none'
    : error
      ? 'poor'
      : hasSignal
        ? 'good'
        : connected
          ? 'weak'
          : 'weak'

  useEffect(() => {
    if (!deviceId && !manualId.trim() && devices.length > 0)
      setDeviceId(devices[0].id)
  }, [devices, deviceId, manualId])

  const handleConfirm = () => {
    if (activeId) setSelectedDeviceId(activeId)
    setDeviceConnected(true)
    navigate('/baseline')
  }

  const ts = liveData && typeof liveData.ts === 'number' ? liveData.ts : null

  return (
    <div className="connect-page">
      <div className="connect-card">
        <h1>Connect NeuroCalm device</h1>
        <p className="connect-intro">
          Pair your device, verify Firebase streaming, and check signal quality before calibration.
        </p>

        <ol className="connect-steps">
          {CONNECT_STEPS.map((step, i) => (
            <li key={i}>
              <span className="step-num">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <section className="connect-device-select">
          <h2>Device ID</h2>
          {devices.length > 0 && (
            <div className="connect-device-pill-list">
              {devices.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className={`connect-device-pill ${deviceId === d.id && !manualId.trim() ? 'active' : ''}`}
                  onClick={() => { setDeviceId(d.id); setManualId('') }}
                >
                  {d.id}
                </button>
              ))}
            </div>
          )}
          <input
            type="text"
            placeholder="Or type device ID (e.g. 1, 2, 3)"
            value={manualId}
            onChange={(e) => { setManualId(e.target.value); if (e.target.value) setDeviceId('') }}
            className="connect-manual-id"
          />
          {activeId && (
            <p className="connect-path">
              Firebase path: <code>{DB_PATHS.eegLive(activeId)}</code>
            </p>
          )}
        </section>

        <section className="connect-quality">
          <h2>Live connection status</h2>
          {!activeId ? (
            <p className="muted">Select or type a device ID above.</p>
          ) : (
            <>
              <div className={`quality-badge quality-${connectionQuality}`}>
                {connectionQuality === 'good' && '● Connected — receiving live features'}
                {connectionQuality === 'weak' && '◌ Waiting — verify Firebase stream'}
                {connectionQuality === 'poor' && '✕ Disconnected — check connection'}
              </div>
              <p className="muted" style={{ marginTop: '0.5rem' }}>
                Signal quality:{' '}
                <strong>
                  {connectionQuality === 'good' ? 'Good' : connectionQuality === 'weak' ? 'Weak' : 'Poor'}
                </strong>
                {ts != null && ` · last update ${new Date(ts < 1e12 ? ts : ts).toLocaleTimeString()}`}
              </p>
            </>
          )}
        </section>

        <div className="connect-toggle-row">
          <button type="button" className="btn btn-ghost" onClick={() => setShowGuide((v) => !v)}>
            {showGuide ? 'Hide' : 'Show'} electrode placement guide
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setShowTrouble((v) => !v)}>
            {showTrouble ? 'Hide' : 'Show'} troubleshooting
          </button>
        </div>

        {showGuide && (
          <section className="connect-extra">
            <h2>Electrode placement guide</h2>
            <ul className="connect-extra-list">
              {ELECTRODE_GUIDE.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.detail}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {showTrouble && (
          <section className="connect-extra">
            <h2>Troubleshooting</h2>
            <ul className="connect-extra-list">
              {TROUBLESHOOTING.map((item) => (
                <li key={item.q}>
                  <strong>{item.q}</strong>
                  <span>{item.a}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="connect-actions">
          <button type="button" className="btn btn-teal" onClick={handleConfirm} disabled={!activeId}>
            Device connected — Continue to Baseline →
          </button>
          <Link to="/dashboard" className="muted" style={{ marginLeft: '1rem' }}>Skip to dashboard</Link>
        </div>
      </div>
    </div>
  )
}
