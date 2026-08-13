/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_DATABASE_URL: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_STORAGE_BUCKET: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string
  readonly VITE_FIREBASE_APP_ID: string
  /** Optional: Firebase path for live sensor data (default: eeg_live). Your device writes to this path + /deviceId */
  readonly VITE_FIREBASE_LIVE_PATH?: string
  /** Set to "true" only for local demo docs; Adaptive page has its own simulation toggle. */
  readonly VITE_EEG_SIMULATION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
