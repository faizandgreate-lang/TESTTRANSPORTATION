# Firebase setup (sync + mobile push)

Follow these steps so **all drivers and admin** see the same conversations on every phone, with **push notifications** when the app is in the background.

## Part 1 — Create Firebase project (15 min)

1. Go to [Firebase Console](https://console.firebase.google.com) → **Add project** → name e.g. `carepro-transport`
2. **Build → Firestore Database** → Create database → **Start in test mode** (we fix rules below)
3. **Build → Authentication** → Get started → enable **Email/Password** and **Google**
4. **Project settings** (gear) → **Your apps** → **Web** `</>` → register app
5. Copy the `firebaseConfig` object into **`firebase-config.js`** (all fields + leave `vapidKey` for step 4)

Example:

```javascript
export const FIREBASE_CONFIG = {
  apiKey: 'AIza...',
  authDomain: 'carepro-transport.firebaseapp.com',
  projectId: 'carepro-transport',
  storageBucket: 'carepro-transport.appspot.com',
  messagingSenderId: '123456789',
  appId: '1:123456789:web:abc',
  vapidKey: ''  // step 4
};
```

6. Copy the **same** `apiKey`, `projectId`, etc. into **`firebase-messaging-sw.js`** → `FIREBASE_SW_CONFIG` (required for background push)

## Part 2 — Firestore rules + index

**Firestore → Rules** — paste (tighten later with Firebase Auth):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /requests/{requestId} {
      allow read, write: if true;
      match /messages/{messageId} {
        allow read, write: if true;
      }
    }
    match /notifications/{id} {
      allow read, write: if true;
    }
    match /fcm_tokens/{userId} {
      allow read, write: if true;
    }
  }
}
```

Publish. For production, switch to `request.auth != null`.

**Indexes:** If the console shows a link to create a composite index for `notifications`, click it. Needed fields: `targetRole`, `targetUserId`, `createdAt`.

## Part 3 — Run the site locally

`ERR_CONNECTION_REFUSED` means **no server is running** on that port.

```bash
cd /Users/mohammadkhan/Downloads/Transportation-main
python3 -m http.server 8080
```

Open: **http://localhost:8080/login.html**

Keep the terminal open. Closing it stops the server.

### Quick checks if it still fails

| Check | What to do |
|--------|------------|
| Wrong port | URL must match terminal (8080 vs 8765) |
| Server not started | Run the `python3` command above |
| Wrong folder | `cd` into `Transportation-main` first |
| Firewall/VPN | Try `127.0.0.1:8080` instead of `localhost` |

## Part 4 — Push notifications (mobile-style)

1. Firebase → **Build → Cloud Messaging**
2. **Web Push certificates** → Generate key pair → copy **public key** → `vapidKey` in `firebase-config.js`
3. Deploy over **HTTPS** (required for push). Options:
   - [Firebase Hosting](https://firebase.google.com/docs/hosting) (free HTTPS)
   - [Netlify](https://netlify.com) / [Vercel](https://vercel.com) drag-and-drop the folder
4. On phone: open site in **Chrome** → menu → **Add to Home screen** (uses `manifest.json` like an app)
5. Allow **notifications** when prompted (driver + admin pages)

### Optional: send push from Firebase when admin replies

For automatic push without Cloud Functions, the app already shows **in-app notifications** and **browser notifications** when the tab is open. For push while app is closed, add a [Cloud Function](https://firebase.google.com/docs/functions) on new `notifications` documents that calls FCM — ask if you want this added.

## Part 5 — Verify sync

1. Fill `firebase-config.js` and `firebase-messaging-sw.js`
2. Open **driver** on phone + **admin** on laptop
3. Driver submits request → should appear on admin **within 1–2 seconds**
4. Admin replies → driver sees it live + notification bell updates

## Config files

| File | Purpose |
|------|---------|
| `firebase-config.js` | Web app config + VAPID key |
| `firebase-core.js` | `initializeApp`, Analytics, Firestore, Messaging |
| `firebase.js` | Requests, notifications, real-time listeners |
| `firebase-messaging-sw.js` | Background push (keep in sync with config) |

Add **VAPID key** to `FIREBASE_VAPID_KEY` in `firebase-config.js` (Cloud Messaging → Web Push certificates).

## Hosting command (Firebase)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # public directory: . 
firebase deploy
```

Your live URL will be `https://YOUR-PROJECT.web.app` — use that for mobile home screen and push.
