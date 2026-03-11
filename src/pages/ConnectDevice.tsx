import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '@/contexts/UserContext'
import { useEegLive } from '@/hooks/useEegLive'
import { useDevices } from '@/hooks/useDevices'
import './ConnectDevice.css'

const CONNECT_STEPS = [
  'Turn on your EEG headband and ensure it is charged.',
  'Connect the headband to your laptop using the USB cable (or Bluetooth if your device supports it).',
  'Wait for your computer to recognize the device. On Mac, check System Settings → Bluetooth or look for the device in your list of connected devices.',
  'Open the NeuroCalm app on this browser and keep this tab active so we can receive live data.',
]

export default function ConnectDevice() {
  const { setDeviceConnected, onboarding } = useUser()
  const navigate = useNavigate()
  const { devices } = useDevices()
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const [manualId, setManualId] = useState('')
  const activeId = deviceId || (manualId.trim() || '')
  const { data: liveData, error } = useEegLive(activeId || null)

  const hasSignal = liveData != null && (
    typeof (liveData as { alpha?: number }).alpha === 'number' ||
    typeof (liveData as { stressIndex?: number }).stressIndex === 'number'
  )
  const connectionQuality = !activeId ? 'none' : error ? 'poor' : hasSignal ? 'good' : 'weak'

  const handleConfirm = () => {
    setDeviceConnected(true)
    navigate('/baseline')
  }

  return (
    <div className="connect-page">
      <div className="connect-card">
        <h1>Connect your device</h1>
        <p className="connect-intro">Follow these steps to connect your EEG headband to your laptop.</p>

        <ol className="connect-steps">
          {CONNECT_STEPS.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        <section className="connect-device-select">
          <h2>Select your device</h2>
          {devices.length > 0 ? (
            <select value={deviceId} onChange={(e) => { setDeviceId(e.target.value); setManualId(''); }}>
              <option value="">Choose…</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name ?? d.id}</option>
              ))}
            </select>
          ) : null}
          <input
            type="text"
            placeholder="Or type your device ID"
            value={manualId}
            onChange={(e) => { setManualId(e.target.value); if (e.target.value) setDeviceId(''); }}
            className="connect-manual-id"
          />
        </section>

        <section className="connect-quality">
          <h2>Connection quality</h2>
          {!activeId ? (
            <p className="muted">Select or enter a device ID above.</p>
          ) : (
            <>
              <div className={`quality-badge quality-${connectionQuality}`}>
                {connectionQuality === 'good' && 'Good — Receiving data'}
                {connectionQuality === 'weak' && 'Weak — Waiting for signal'}
                {connectionQuality === 'poor' && 'Poor — Check connection'}
              </div>
              {connectionQuality === 'weak' && (
                <ul className="quality-tips">
                  <li>Make sure the headband is on and paired/connected.</li>
                  <li>Ensure the device is writing data to the app (check your device app or firmware).</li>
                  <li>Try refreshing the page after connecting.</li>
                </ul>
              )}
              {connectionQuality === 'poor' && (
                <ul className="quality-tips">
                  <li>Check the USB or Bluetooth connection.</li>
                  <li>Restart the headband and try again.</li>
                  <li>Confirm the correct device ID is used if your system requires it.</li>
                </ul>
              )}
            </>
          )}
        </section>

        <div className="connect-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleConfirm}
          >
            I’ve connected my device — Continue
          </button>
        </div>
      </div>
    </div>
  )
}
