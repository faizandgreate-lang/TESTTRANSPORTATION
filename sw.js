/* Service Worker for Care-Pro PWA — caching + Firebase push */

const CACHE_NAME = 'carepro-v2';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/workers.html',
  '/login.html',
  '/styles.css',
  '/logo.png',
  '/footer.js',
  '/manifest.json'
];

// Install — cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch(err => {
        console.warn('Some assets failed to cache:', err);
      });
    })
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

// Fetch — network-first with cache fallback
self.addEventListener('fetch', (event) => {
  // Skip non-GET and chrome-extension requests
  if (event.request.method !== 'GET') return;
  if (event.request.url.startsWith('chrome-extension://')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Cache successful responses
        if (response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, clone).catch(() => {});
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});

// Firebase push notifications (background)
const FIREBASE_SW_CONFIG = {
  apiKey: 'AIzaSyAFvtVsqGenGZIp7PpL53zbUXHstt8DLNQ',
  authDomain: 'carepro-transport.firebaseapp.com',
  projectId: 'carepro-transport',
  storageBucket: 'carepro-transport.firebasestorage.app',
  messagingSenderId: '994135347076',
  appId: '1:994135347076:web:62ff158d3649ec93f897d1',
  measurementId: 'G-FCHDZ5QMLL'
};

try {
  importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/11.6.0/firebase-messaging-compat.js');

  firebase.initializeApp(FIREBASE_SW_CONFIG);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || 'Care-Pro Transportation';
    self.registration.showNotification(title, {
      body: payload.notification?.body || '',
      icon: '/logo.png',
      badge: '/logo.png',
      data: payload.data || {}
    });
  });
} catch (e) {
  console.warn('Firebase messaging not available in SW:', e);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/index.html';
  event.waitUntil(clients.openWindow(url));
});
