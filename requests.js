import { isFirebaseEnabled, initFirebase } from './firebase.js';
import * as fb from './firebase.js';

const REQUESTS_KEY = 'carepro_requests';
const NOTIFICATIONS_KEY = 'carepro_notifications';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

let firebaseReady = false;

export async function ensureBackend() {
  if (isFirebaseEnabled() && !firebaseReady) {
    firebaseReady = await initFirebase();
  }
  return isFirebaseEnabled() && firebaseReady;
}

// ——— Local fallback ———

function getAllRequestsLocal() {
  const raw = localStorage.getItem(REQUESTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw).sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

function saveRequestsLocal(requests) {
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests));
}

// ——— Public API ———

export async function getAllRequests() {
  if (await ensureBackend()) return fb.fbGetAllRequests();
  return getAllRequestsLocal();
}

export async function getDriverRequests(driverLoginId) {
  const all = await getAllRequests();
  return all.filter(r => r.driverLoginId === driverLoginId);
}

export async function createRequest(data) {
  if (await ensureBackend()) return fb.fbCreateRequest(data);
  return createRequestLocal(data);
}

function createRequestLocal({ driverLoginId, driverName, busNumber, message }) {
  const requests = getAllRequestsLocal();
  const now = Date.now();
  const request = {
    id: uid(),
    driverLoginId,
    driverName,
    busNumber,
    message,
    createdAt: now,
    datetime: new Date(now).toISOString(),
    status: 'open',
    messages: [{ id: uid(), from: 'driver', fromName: driverName, text: message, createdAt: now }]
  };
  requests.unshift(request);
  saveRequestsLocal(requests);
  addNotificationLocal({
    targetRole: 'admin',
    targetUserId: 'admin',
    type: 'new_request',
    requestId: request.id,
    messageKey: 'newRequestFrom',
    messageParams: { name: driverName },
    preview: message.slice(0, 80)
  });
  return request;
}

export async function addReply(requestId, data) {
  if (await ensureBackend()) return fb.fbAddReply(requestId, data);
  return addReplyLocal(requestId, data);
}

function addReplyLocal(requestId, { from, fromName, text }) {
  const requests = getAllRequestsLocal();
  const idx = requests.findIndex(r => r.id === requestId);
  if (idx === -1) return null;
  const msg = { id: uid(), from, fromName, text, createdAt: Date.now() };
  requests[idx].messages.push(msg);
  requests[idx].status = from === 'admin' ? 'replied' : 'open';
  requests[idx].updatedAt = Date.now();
  saveRequestsLocal(requests);
  if (from === 'admin') {
    addNotificationLocal({
      targetRole: 'driver',
      targetUserId: requests[idx].driverLoginId,
      type: 'admin_reply',
      requestId,
      messageKey: 'replyFromAdmin',
      preview: text.slice(0, 80)
    });
  } else {
    addNotificationLocal({
      targetRole: 'admin',
      targetUserId: 'admin',
      type: 'driver_reply',
      requestId,
      messageKey: 'replyFromDriver',
      messageParams: { name: fromName },
      preview: text.slice(0, 80)
    });
  }
  return requests[idx];
}

export async function closeRequest(requestId) {
  if (await ensureBackend()) return fb.fbCloseRequest(requestId);
  const requests = getAllRequestsLocal();
  const idx = requests.findIndex(r => r.id === requestId);
  if (idx === -1) return;
  requests[idx].status = 'closed';
  requests[idx].updatedAt = Date.now();
  saveRequestsLocal(requests);
}

/** Real-time: returns unsubscribe function */
export function subscribeAllRequests(callback) {
  if (isFirebaseEnabled()) {
    let unsub = () => {};
    initFirebase().then(async (ok) => {
      if (ok) unsub = await fb.subscribeAllRequestsAsync(callback);
      else callback(getAllRequestsLocal());
    });
    return () => unsub();
  }
  callback(getAllRequestsLocal());
  const interval = setInterval(() => callback(getAllRequestsLocal()), 3000);
  return () => clearInterval(interval);
}

export function subscribeDriverRequests(driverLoginId, callback) {
  return subscribeAllRequests((all) => callback(all.filter(r => r.driverLoginId === driverLoginId)));
}

// ——— Notifications ———

function getAllNotificationsLocal() {
  const raw = localStorage.getItem(NOTIFICATIONS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function addNotificationLocal(data) {
  const all = getAllNotificationsLocal();
  all.unshift({ id: uid(), read: false, createdAt: Date.now(), ...data });
  if (all.length > 200) all.length = 200;
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(all));
}

export async function getNotificationsFor(userId, role) {
  if (await ensureBackend()) {
    return new Promise((resolve) => {
      let unsub = () => {};
      initFirebase().then(async (ok) => {
        if (!ok) return resolve([]);
        unsub = await fb.subscribeNotificationsAsync(userId, role, (list) => {
          unsub();
          resolve(list);
        });
      });
      setTimeout(() => resolve([]), 5000);
    });
  }
  return getAllNotificationsLocal().filter(n => {
    if (n.targetRole !== role) return false;
    if (role === 'admin') return n.targetUserId === 'admin';
    return n.targetUserId === userId;
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export function subscribeNotifications(userId, role, callback) {
  if (isFirebaseEnabled()) {
    let unsub = () => {};
    initFirebase().then(async (ok) => {
      if (ok) unsub = await fb.subscribeNotificationsAsync(userId, role, callback);
      else callback(filterNotifsLocal(userId, role));
    });
    return () => unsub();
  }
  callback(filterNotifsLocal(userId, role));
  const interval = setInterval(() => callback(filterNotifsLocal(userId, role)), 3000);
  return () => clearInterval(interval);
}

function filterNotifsLocal(userId, role) {
  return getAllNotificationsLocal().filter(n => {
    if (n.targetRole !== role) return false;
    if (role === 'admin') return n.targetUserId === 'admin';
    return n.targetUserId === userId;
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export async function markNotificationRead(id) {
  if (await ensureBackend()) return fb.fbMarkNotificationRead(id);
  const all = getAllNotificationsLocal();
  const n = all.find(x => x.id === id);
  if (n) n.read = true;
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(all));
}

export async function markAllNotificationsRead(userId, role) {
  if (await ensureBackend()) return fb.fbMarkAllNotificationsRead(userId, role);
  const all = getAllNotificationsLocal();
  all.forEach(n => {
    if (n.targetRole === role) {
      if (role === 'admin' && n.targetUserId === 'admin') n.read = true;
      if (role === 'driver' && n.targetUserId === userId) n.read = true;
    }
  });
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(all));
}

export function getUnreadCountFromList(list) {
  return list.filter(n => !n.read).length;
}
