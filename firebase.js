import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  where,
  onSnapshot,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';
import {
  initFirebaseCore,
  isFirebaseConfigured,
  getDb,
  getMessagingInstance,
  FIREBASE_VAPID_KEY
} from './firebase-core.js';

let ready = false;

export function isFirebaseEnabled() {
  return isFirebaseConfigured();
}

export async function initFirebase() {
  if (!isFirebaseEnabled() || ready) return ready;
  await initFirebaseCore();
  ready = !!getDb();
  return ready;
}

async function loadMessagesForRequest(requestId) {
  const db = getDb();
  const snap = await getDocs(
    query(collection(db, 'requests', requestId, 'messages'), orderBy('createdAt', 'asc'))
  );
  return snap.docs.map((d, i) => ({ id: d.id || String(i), ...d.data() }));
}

export async function fbCreateRequest({ driverLoginId, driverName, busNumber, message }) {
  const db = getDb();
  const now = Date.now();
  const ref = doc(collection(db, 'requests'));
  const request = {
    id: ref.id,
    driverLoginId,
    driverName,
    busNumber,
    message,
    createdAt: now,
    datetime: new Date(now).toISOString(),
    status: 'open',
    updatedAt: now
  };

  await setDoc(ref, { ...request, createdAtServer: serverTimestamp() });
  await addDoc(collection(db, 'requests', ref.id, 'messages'), {
    from: 'driver',
    fromName: driverName,
    text: message,
    createdAt: now
  });

  await fbAddNotification({
    targetRole: 'admin',
    targetUserId: 'admin',
    type: 'new_request',
    requestId: ref.id,
    messageKey: 'newRequestFrom',
    messageParams: { name: driverName },
    preview: message.slice(0, 80)
  });

  return {
    ...request,
    messages: [{ id: '1', from: 'driver', fromName: driverName, text: message, createdAt: now }]
  };
}

export async function fbAddReply(requestId, { from, fromName, text }) {
  const db = getDb();
  const now = Date.now();

  await addDoc(collection(db, 'requests', requestId, 'messages'), {
    from,
    fromName,
    text,
    createdAt: now
  });

  await updateDoc(doc(db, 'requests', requestId), {
    status: from === 'admin' ? 'replied' : 'open',
    updatedAt: now
  });

  const reqDoc = await getDoc(doc(db, 'requests', requestId));
  const reqData = reqDoc.data();
  const messages = await loadMessagesForRequest(requestId);

  if (from === 'admin') {
    await fbAddNotification({
      targetRole: 'driver',
      targetUserId: reqData.driverLoginId,
      type: 'admin_reply',
      requestId,
      messageKey: 'replyFromAdmin',
      preview: text.slice(0, 80)
    });
    // Schedule 2nd notification after 15 mins
    setTimeout(() => {
      fbAddNotification({
        targetRole: 'driver',
        targetUserId: reqData.driverLoginId,
        type: 'admin_reply_reminder',
        requestId,
        messageKey: 'replyFromAdminReminder',
        preview: text.slice(0, 80)
      }).catch(console.error);
    }, 15 * 60 * 1000);
  } else {
    await fbAddNotification({
      targetRole: 'admin',
      targetUserId: 'admin',
      type: 'driver_reply',
      requestId,
      messageKey: 'replyFromDriver',
      messageParams: { name: fromName },
      preview: text.slice(0, 80)
    });
    // Schedule 2nd notification after 15 mins
    setTimeout(() => {
      fbAddNotification({
        targetRole: 'admin',
        targetUserId: 'admin',
        type: 'driver_reply_reminder',
        requestId,
        messageKey: 'replyFromDriverReminder',
        messageParams: { name: fromName },
        preview: text.slice(0, 80)
      }).catch(console.error);
    }, 15 * 60 * 1000);
  }

  return { id: requestId, ...reqData, messages };
}

export async function fbCloseRequest(requestId) {
  await updateDoc(doc(getDb(), 'requests', requestId), {
    status: 'closed',
    updatedAt: Date.now()
  });
}

export async function fbCreateAdminMessage(driverLoginId, text) {
  const db = getDb();
  const now = Date.now();
  const ref = doc(collection(db, 'admin_messages'));
  const msg = {
    id: ref.id,
    driverLoginId,
    text,
    createdAt: now,
    datetime: new Date(now).toISOString()
  };
  await setDoc(ref, msg);

  await fbAddNotification({
    targetRole: 'driver',
    targetUserId: driverLoginId,
    type: 'admin_message',
    messageKey: 'messageFromAdmin',
    preview: text.slice(0, 80)
  });
  return msg;
}

export async function subscribeAdminMessagesAsync(driverLoginId, callback) {
  return onSnapshot(
    query(
      collection(getDb(), 'admin_messages'),
      where('driverLoginId', '==', driverLoginId),
      orderBy('createdAt', 'desc')
    ),
    (snap) => callback(snap.docs.map(d => ({ ...d.data(), id: d.id }))),
    (err) => {
      console.error('Admin messages listener error', err);
      callback([]);
    }
  );
}

export async function fbGetAllRequests() {
  const snap = await getDocs(
    query(collection(getDb(), 'requests'), orderBy('createdAt', 'desc'))
  );
  const list = [];
  for (const d of snap.docs) {
    const messages = await loadMessagesForRequest(d.id);
    list.push({ ...d.data(), id: d.id, messages });
  }
  return list;
}

export async function subscribeAllRequestsAsync(callback) {
  return onSnapshot(
    query(collection(getDb(), 'requests'), orderBy('createdAt', 'desc')),
    async (snap) => {
      const list = [];
      for (const d of snap.docs) {
        const messages = await loadMessagesForRequest(d.id);
        list.push({ ...d.data(), id: d.id, messages });
      }
      callback(list);
    }
  );
}

export async function subscribeDriverRequestsAsync(driverLoginId, callback) {
  return subscribeAllRequestsAsync((all) => {
    callback(all.filter(r => r.driverLoginId === driverLoginId));
  });
}

export async function fbAddNotification(data) {
  await addDoc(collection(getDb(), 'notifications'), {
    read: false,
    createdAt: Date.now(),
    ...data
  });
}

export async function subscribeNotificationsAsync(userId, role, callback) {
  const db = getDb();
  let notifsRole = [];
  let notifsAll = [];

  const update = () => {
    const combined = [...notifsRole, ...notifsAll].sort((a, b) => b.createdAt - a.createdAt);
    // Deduplicate just in case
    const unique = [];
    const seen = new Set();
    for (const n of combined) {
      if (!seen.has(n.id)) {
        seen.add(n.id);
        unique.push(n);
      }
    }
    callback(unique);
  };

  const unsubRole = onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetRole', '==', role),
      where('targetUserId', '==', role === 'admin' ? 'admin' : userId)
    ),
    (snap) => {
      notifsRole = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      update();
    },
    (err) => console.error('Notifications listener error (role)', err)
  );

  const unsubAll = onSnapshot(
    query(
      collection(db, 'notifications'),
      where('targetRole', '==', 'all')
    ),
    (snap) => {
      notifsAll = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      update();
    },
    (err) => console.error('Notifications listener error (all)', err)
  );

  return () => {
    unsubRole();
    unsubAll();
  };
}

export async function fbMarkNotificationRead(id) {
  await updateDoc(doc(getDb(), 'notifications', id), { read: true });
}

export async function fbMarkAllNotificationsRead(userId, role) {
  const db = getDb();
  const qRole = query(
    collection(db, 'notifications'),
    where('targetRole', '==', role),
    where('targetUserId', '==', role === 'admin' ? 'admin' : userId),
    where('read', '==', false)
  );
  const qAll = query(
    collection(db, 'notifications'),
    where('targetRole', '==', 'all'),
    where('read', '==', false)
  );
  const [snapRole, snapAll] = await Promise.all([getDocs(qRole), getDocs(qAll)]);
  
  const batch = writeBatch(db);
  snapRole.docs.forEach(d => batch.update(doc(db, 'notifications', d.id), { read: true }));
  snapAll.docs.forEach(d => batch.update(doc(db, 'notifications', d.id), { read: true }));
  await batch.commit();
}

export async function fbNotifyScheduleChangeIfNew(hash) {
  const db = getDb();
  const docRef = doc(db, 'system_state', 'schedule_hash');
  const snap = await getDoc(docRef);
  
  if (!snap.exists() || snap.data().hash !== hash) {
    await setDoc(docRef, { hash, updatedAt: Date.now() });
    await fbAddNotification({
      targetRole: 'all',
      targetUserId: 'all',
      type: 'schedule_change',
      messageKey: 'scheduleChanged',
      preview: ''
    });
  }
}

export async function setupPushNotifications(userId) {
  const messaging = getMessagingInstance();
  if (!messaging || !FIREBASE_VAPID_KEY) return false;

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;

    const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const token = await getToken(messaging, {
      vapidKey: FIREBASE_VAPID_KEY,
      serviceWorkerRegistration: swReg
    });

    if (token) {
      await setDoc(doc(getDb(), 'fcm_tokens', userId), { token, updatedAt: Date.now() }, { merge: true });
    }

    onMessage(messaging, (payload) => {
      const title = payload.notification?.title || 'Care-Pro';
      const body = payload.notification?.body || '';
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/logo.png' });
      }
      document.dispatchEvent(new CustomEvent('fcmMessage', { detail: payload }));
    });

    return true;
  } catch (e) {
    console.warn('Push setup failed', e);
    return false;
  }
}

// --- LOCATION TRACKING ---
export async function fbSaveLocation(userId, name, lat, lon) {
  const db = getDb();
  await setDoc(doc(db, 'driver_locations', userId), {
    userId,
    name,
    lat,
    lon,
    timestamp: Date.now()
  });
}

export async function fbGetLocations() {
  const db = getDb();
  const snap = await getDocs(collection(db, 'driver_locations'));
  return snap.docs.map(d => d.data());
}

// --- DUTY LOGS ---
export async function fbSaveDutyLog(logData) {
  const db = getDb();
  const ref = doc(collection(db, 'duty_logs'));
  const data = { id: ref.id, ...logData, createdAt: Date.now() };
  await setDoc(ref, data);
  return data;
}

export async function fbUpdateDutyLog(id, updates) {
  const db = getDb();
  await updateDoc(doc(db, 'duty_logs', id), updates);
}

export async function fbGetDutyLogs() {
  const db = getDb();
  const snap = await getDocs(collection(db, 'duty_logs'));
  return snap.docs.map(d => d.data());
}
