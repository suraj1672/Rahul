# How to get your Firebase config for .env

1. Go to **https://console.firebase.google.com** and open your project (or create one).

2. Click the **gear icon** next to "Project Overview" → **Project settings**.

3. Scroll to **"Your apps"**. If you don’t have a web app:
   - Click **</> (Web)** to add one.
   - Register the app (nickname optional), then you’ll see a `firebaseConfig` object.

4. Copy each value into your `.env` file as shown below.

   | .env variable | Where in Firebase |
   |---------------|-------------------|
   | `VITE_FIREBASE_API_KEY` | `config.apiKey` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `config.authDomain` (e.g. `myproject.firebaseapp.com`) |
   | `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL (see step 5) |
   | `VITE_FIREBASE_PROJECT_ID` | `config.projectId` |
   | `VITE_FIREBASE_STORAGE_BUCKET` | `config.storageBucket` |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | `config.messagingSenderId` |
   | `VITE_FIREBASE_APP_ID` | `config.appId` |

5. **Database URL**: In the left sidebar go to **Build → Realtime Database**.  
   The URL at the top (e.g. `https://YOUR-PROJECT-id-default-rtdb.firebaseio.com`) is your `VITE_FIREBASE_DATABASE_URL`.  
   If you haven’t created the database yet, click **Create Database** first.

6. Enable **Authentication**: Build → Authentication → Get started → enable **Email/Password** sign-in.

7. After editing `.env`, **restart the dev server** (stop with Ctrl+C, then run `npm run dev` again).
