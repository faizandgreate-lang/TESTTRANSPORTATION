import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import { getMessaging, isSupported as isMessagingSupported } from 'firebase/messaging';
import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY } from './firebase-config.js';

export { FIREBASE_VAPID_KEY };

let app = null;
let db = null;
let messaging = null;
let analytics = null;
let ready = false;

export function isFirebaseConfigured() {
  return !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
}

export async function initFirebaseCore() {
  if (!isFirebaseConfigured() || ready) {
    return { app, db, messaging, analytics, ready };
  }

  app = initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);

  try {
    if (await isAnalyticsSupported()) {
      analytics = getAnalytics(app);
    }
  } catch (e) {
    console.warn('Analytics not available', e);
  }

  try {
    if (await isMessagingSupported()) {
      messaging = getMessaging(app);
    }
  } catch (e) {
    console.warn('Messaging not available', e);
  }

  ready = true;
  return { app, db, messaging, analytics, ready: true };
}

export function getDb() {
  return db;
}

export function getMessagingInstance() {
  return messaging;
}

export function getFirebaseApp() {
  return app;
}
