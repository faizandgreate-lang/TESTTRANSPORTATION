import { initI18n, setupLangToggle, t, applyTranslations } from './i18n.js';
import { requireAuth, logout, syncAccountsFromDrivers } from './auth.js';
import {
  addReply, closeRequest, subscribeAllRequests, subscribeNotifications,
  getUnreadCountFromList, markNotificationRead, markAllNotificationsRead
} from './requests.js';
import { isFirebaseEnabled, initFirebase, setupPushNotifications } from './firebase.js';
import { fetchSheetData, loadScheduleCache, saveScheduleCache } from './sheets.js';
import { transportationData } from './data.js';
import { APP_CONFIG } from './config.js';

let session = null;
let activeRequestId = null;
let currentFilter = 'all';
let searchQuery = '';
let allRequests = [];
let adminNotifications = [];

function showToast(msg, type = 'info') {
  const c = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${msg}</span>`;
  c.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function initTheme() {
  const theme = localStorage.getItem('carepro_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('carepro_theme', next);
  });
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function statusLabel(status) {
  if (status === 'closed') return t('statusClosed');
  if (status === 'replied') return t('statusReplied');
  return t('statusOpen');
}

function getFilteredRequests() {
  let list = allRequests;
  if (currentFilter === 'open') list = list.filter(r => r.status !== 'closed');
  if (currentFilter === 'closed') list = list.filter(r => r.status === 'closed');
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(r =>
      r.driverName.toLowerCase().includes(q) ||
      r.busNumber.toLowerCase().includes(q) ||
      r.message.toLowerCase().includes(q)
    );
  }
  return list;
}

function renderRequestList() {
  const list = document.getElementById('admin-requests-list');
  const requests = getFilteredRequests();

  document.getElementById('admin-stat-pending').textContent =
    allRequests.filter(r => r.status !== 'closed').length;

  if (requests.length === 0) {
    list.innerHTML = `<div class="empty-panel"><i class="fa-solid fa-inbox"></i><p>${t('noRequests')}</p></div>`;
    return;
  }

  list.innerHTML = requests.map(r => `
    <div class="request-card compact ${activeRequestId === r.id ? 'active' : ''}" data-id="${r.id}">
      <div class="request-card-top">
        <strong>${escapeHtml(r.driverName)}</strong>
        <span class="badge badge-${r.status === 'open' ? 'warning' : r.status === 'closed' ? 'info' : 'success'}">${statusLabel(r.status)}</span>
      </div>
      <p class="request-preview">${escapeHtml(r.message.slice(0, 60))}${r.message.length > 60 ? '…' : ''}</p>
      <div class="request-meta">
        <span><i class="fa-solid fa-bus"></i> ${escapeHtml(r.busNumber)}</span>
        <span><i class="fa-solid fa-clock"></i> ${new Date(r.createdAt).toLocaleString()}</span>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.request-card').forEach(card => {
    card.addEventListener('click', () => selectRequest(card.dataset.id));
  });
}

function selectRequest(id) {
  activeRequestId = id;
  const req = allRequests.find(r => r.id === id);
  if (!req) return;

  renderRequestList();

  document.getElementById('empty-conversation').style.display = 'none';
  document.getElementById('active-conversation').style.display = 'flex';

  document.getElementById('conv-header').innerHTML = `
    <div>
      <h3>${escapeHtml(req.driverName)}</h3>
      <p><i class="fa-solid fa-bus"></i> ${escapeHtml(req.busNumber)} · ${new Date(req.createdAt).toLocaleString()}</p>
    </div>
    <span class="badge badge-${req.status === 'open' ? 'warning' : 'success'}">${statusLabel(req.status)}</span>
  `;

  const box = document.getElementById('admin-messages');
  box.innerHTML = req.messages.map(m => `
    <div class="msg-bubble ${m.from === 'admin' ? 'msg-mine' : 'msg-other'}">
      <div class="msg-head"><strong>${m.from === 'admin' ? t('admin') : escapeHtml(m.fromName)}</strong>
        <span>${new Date(m.createdAt).toLocaleString()}</span></div>
      <p>${escapeHtml(m.text)}</p>
    </div>
  `).join('');
  box.scrollTop = box.scrollHeight;
}

function renderNotifications() {
  const notifs = adminNotifications;
  const list = document.getElementById('notif-list');
  if (notifs.length === 0) {
    list.innerHTML = `<p class="notif-empty">${t('noNotifications')}</p>`;
    return;
  }
  list.innerHTML = notifs.slice(0, 30).map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}" data-req="${n.requestId || ''}">
      <p>${t(n.messageKey)} ${n.messageParams?.name || ''}</p>
      <small>${n.preview || ''}</small>
      <span class="notif-time">${new Date(n.createdAt).toLocaleString()}</span>
    </div>
  `).join('');

  list.querySelectorAll('.notif-item').forEach(el => {
    el.addEventListener('click', () => {
      markNotificationRead(el.dataset.id);
      if (el.dataset.req) selectRequest(el.dataset.req);
      updateNotifBadge();
      renderNotifications();
    });
  });
}

function updateNotifBadge() {
  const count = getUnreadCountFromList(adminNotifications);
  const badge = document.getElementById('notif-badge');
  if (count > 0) {
    badge.textContent = count > 9 ? '9+' : count;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

async function syncSheets(showLoader = false) {
  const overlay = document.getElementById('loading-overlay');
  if (showLoader) overlay?.classList.add('active');
  try {
    const { drivers, trips } = await fetchSheetData();
    saveScheduleCache(drivers, trips);
    syncAccountsFromDrivers(drivers);
    document.getElementById('admin-stat-drivers').textContent = drivers.length;
    showToast(t('syncSuccess'), 'success');
  } catch {
    const cached = loadScheduleCache();
    const drivers = cached?.drivers || transportationData.drivers;
    document.getElementById('admin-stat-drivers').textContent = drivers.length;
    showToast(t('syncFailed'), 'warning');
  } finally {
    overlay?.classList.remove('active');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initI18n();
  setupLangToggle();
  initTheme();

  session = requireAuth(['admin']);
  if (!session) return;

  document.getElementById('logout-btn').addEventListener('click', logout);

  const cached = loadScheduleCache();
  document.getElementById('admin-stat-drivers').textContent =
    (cached?.drivers || transportationData.drivers).length;

  subscribeAllRequests((list) => {
    allRequests = list;
    renderRequestList();
    if (activeRequestId) selectRequest(activeRequestId);
  });

  subscribeNotifications('admin', 'admin', (list) => {
    adminNotifications = list;
    updateNotifBadge();
    const panel = document.getElementById('notif-panel');
    if (panel?.style.display === 'block') renderNotifications();
  });

  if (isFirebaseEnabled()) {
    initFirebase().then(() => setupPushNotifications('admin'));
  }

  syncSheets(true);
  setInterval(() => syncSheets(false), APP_CONFIG.SYNC_INTERVAL_MS);

  document.getElementById('sync-sheets-btn')?.addEventListener('click', () => syncSheets(true));

  document.getElementById('search-requests')?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    renderRequestList();
  });

  document.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderRequestList();
    });
  });

  document.getElementById('admin-reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeRequestId) return;
    const text = document.getElementById('admin-reply-text').value.trim();
    if (!text) return;
    await addReply(activeRequestId, { from: 'admin', fromName: t('admin'), text });
    document.getElementById('admin-reply-text').value = '';
    selectRequest(activeRequestId);
    updateNotifBadge();
    showToast(t('sendReply'), 'success');
  });

  document.getElementById('close-request-btn')?.addEventListener('click', async () => {
    if (!activeRequestId) return;
    await closeRequest(activeRequestId);
    selectRequest(activeRequestId);
    renderRequestList();
  });

  document.getElementById('notif-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const panel = document.getElementById('notif-panel');
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
    renderNotifications();
  });

  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    markAllNotificationsRead('admin', 'admin');
    updateNotifBadge();
    renderNotifications();
  });

  document.addEventListener('click', () => {
    document.getElementById('notif-panel').style.display = 'none';
  });
  document.getElementById('notif-panel')?.addEventListener('click', e => e.stopPropagation());

  document.addEventListener('fcmMessage', () => updateNotifBadge());

  document.addEventListener('languageChanged', () => {
    applyTranslations();
    renderRequestList();
    if (activeRequestId) selectRequest(activeRequestId);
  });
});
