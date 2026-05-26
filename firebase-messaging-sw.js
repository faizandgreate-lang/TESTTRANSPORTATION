/* Service worker — must match firebase-config.js project */
const FIREBASE_SW_CONFIG = {
  apiKey: 'AIzaSyAFvtVsqGenGZIp7PpL53zbUXHstt8DLNQ',
  authDomain: 'carepro-transport.firebaseapp.com',
  projectId: 'carepro-transport',
  storageBucket: 'carepro-transport.firebasestorage.app',
  messagingSenderId: '994135347076',
  appId: '1:994135347076:web:62ff158d3649ec93f897d1',
  measurementId: 'G-FCHDZ5QMLL'
};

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

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/driver.html';
  event.waitUntil(clients.openWindow(url));
});
