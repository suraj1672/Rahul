# NeuroCalm – Web App

EEG-based stress detection and calming music feedback. This web app lets users log in, run EEG tests (with live data from Firebase), see stress level results, and get song recommendations.

## Features

- **Auth**: Sign up / Sign in with Firebase Auth. Users are tracked for test history.
- **Dashboard**: Quick link to run a test, list of available devices, recent test results.
- **Run Test**: Select device (from Firebase `devices` or type device ID), choose test type (Baseline, Focus, Stress, Recovery), run for a set duration while live EEG is read from Firebase; then see stress level and suggested calming music.
- **History**: View all saved test sessions with stress level and timestamps.
- **Music**: Play/pause suggested tracks (replace placeholder URLs with your royalty-free calming music).

## Firebase setup

1. Create a Firebase project and enable **Authentication** (Email/Password) and **Realtime Database**.
2. Copy `.env.example` to `.env` and set all `VITE_FIREBASE_*` variables from the Firebase console.
3. **Realtime Database structure** the app expects:

   - **Live EEG (required for tests)**  
     Your EEG device should write to:
     ```text
     eeg_live/<deviceId>
     ```
     with one or more of: `alpha`, `beta`, `theta`, `stressIndex` (0–1), `timestamp`.

   - **Device list (optional)**  
     To show devices in the dashboard and test dropdown, add:
     ```text
     devices/
       <deviceId>/
         name: "My Headband"
         lastSeen: <millis>
     ```
     If you don’t use `devices`, users can type the device ID manually on the Run Test page.

   - **User data (written by the app)**  
     - `users/<uid>/profile` – displayName, email, createdAt  
     - `users/<uid>/sessions/<sessionId>` – test sessions (deviceId, testType, readings, finalStressLevel, etc.)

4. Set Realtime Database rules (example; tighten for production):

   ```json
   {
     "rules": {
       "users": {
         "$uid": {
           ".read": "auth != null && auth.uid == $uid",
           ".write": "auth != null && auth.uid == $uid"
         }
       },
       "eeg_live": {
         ".read": "auth != null",
         ".write": true
       },
       "devices": {
         ".read": "auth != null",
         ".write": true
       }
     }
   }
   ```

## Run locally

```bash
npm install
npm run dev
```

Open the URL shown (e.g. http://localhost:5173). Sign up, then run a test with your device ID (same one your hardware uses when writing to `eeg_live/<deviceId>`).

## Test types

- **Baseline (Rest)** – Eyes closed, relaxed; establishes calm baseline.
- **Focus Task** – Mental focus; we measure alertness (beta).
- **Stress Task** – Time-pressured task; we measure stress response.
- **Recovery (Post-Music)** – After calming music; check if stress reduced.

Stress is derived from **alpha/beta ratio** (or `stressIndex` if your device sends it). Higher ratio → calmer. Song suggestions are chosen by stress level (calm / moderate / stress).

## Build

```bash
npm run build
```

Output is in `dist/`. Deploy to any static host (e.g. Firebase Hosting).

## Replace music

Edit `src/components/MusicPlayer.tsx`: update `SONG_URLS` with your track IDs and URLs (e.g. Deep Focus Flow, Ocean Calm, Gentle Mind Reset). Use royalty-free or your own files.
