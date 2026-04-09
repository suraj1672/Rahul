import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import { DB_PATHS } from '@/lib/constants'
import './ConnectDevice.css'

const CONNECT_STEPS = [
  'Turn on your NodeMCU / ESP32 and make sure it is connected to Wi-Fi.',
  'Confirm the firmware is running (check serial monitor for "Firebase ready").',
  'Select the device ID below — IDs are auto-discovered from Firebase.',
  'Keep this browser tab active to receive live EEG data during tests.',
]

export default function ConnectDevice() {
  const { setDeviceConnected } = useUser()
  const navigate = useNavigate()
  const { devices } = useDevices()
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const [manualId, setManualId] = useState('')
  const activeId = deviceId || (manualId.trim() || '')

  const { data: liveData, error } = useEegLive(activeId || null)

  const hasSignal = liveData != null && (
    typeof (liveData as Record<string, unknown>).alpha === 'number' ||
    typeof (liveData as Record<string, unknown>).stressIndex === 'number' ||
    Object.keys(liveData).length > 0
  )
  const connectionQuality = !activeId ? 'none' : error ? 'poor' : hasSignal ? 'good' : 'weak'

  useEffect(() => {
    if (!deviceId && !manualId.trim() && devices.length > 0)
      setDeviceId(devices[0].id)
  }, [devices, deviceId, manualId])

  const handleConfirm = () => {
    setDeviceConnected(true)
    navigate('/baseline')
  }

  return (
    <div className="connect-page">
      <div className="connect-card">
        <h1>Connect your device</h1>
        <p className="connect-intro">Follow these steps, then select your NodeMCU to verify the connection.</p>

        <ol className="connect-steps">
          {CONNECT_STEPS.map((step, i) => (
            <li key={i}>
              <span className="step-num">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <section className="connect-device-select">
          <h2>Select your NodeMCU device</h2>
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
              Reading: <code>{DB_PATHS.eegLive(activeId)}</code>
            </p>
          )}
        </section>

        <section className="connect-quality">
          <h2>Connection quality</h2>
          {!activeId ? (
            <p className="muted">Select or type a device ID above.</p>
          ) : (
            <>
              <div className={`quality-badge quality-${connectionQuality}`}>
                {connectionQuality === 'good' && '● Good — receiving data'}
                {connectionQuality === 'weak' && '◌ Weak — waiting for signal'}
                {connectionQuality === 'poor' && '✕ Poor — check connection'}
              </div>
              {connectionQuality === 'weak' && (
                <ul className="quality-tips">
                  <li>Check the ESP32 serial monitor shows "Firebase ready".</li>
                  <li>Make sure the firmware writes to <code>eeg_stream/features/{activeId}</code>.</li>
                  <li>Verify DEVICE_ID in the firmware matches the ID you selected.</li>
                </ul>
              )}
              {connectionQuality === 'poor' && (
                <ul className="quality-tips">
                  <li>Re-flash the ESP32 firmware and reboot.</li>
                  <li>Check Wi-Fi credentials in the sketch.</li>
                  <li>Confirm Firebase API key and database URL are correct.</li>
                </ul>
              )}
            </>
          )}
        </section>

        <div className="connect-actions">
          <button type="button" className="btn btn-teal" onClick={handleConfirm}>
            Device connected — Continue to Baseline Test →
          </button>
        </div>
      </div>
    </div>
  )
}
