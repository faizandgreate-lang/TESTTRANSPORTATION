import { initI18n, setupLangToggle, t, applyTranslations } from './i18n.js';
import { requireAuth, logout, findDriverByName, syncAccountsFromDrivers } from './auth.js';
import {
  createRequest, addReply, subscribeDriverRequests, subscribeNotifications,
  getUnreadCountFromList, markNotificationRead, markAllNotificationsRead
} from './requests.js';
import { isFirebaseEnabled, initFirebase, setupPushNotifications } from './firebase.js';
import {
  fetchSheetData, loadScheduleCache, saveScheduleCache, getNormalizedName,
  getDriverDutyStatus,
  getScheduleForDriver,
  buildTripTimelineHtml,
  DRIVER_DETAIL_FIELDS
} from './sheets.js';
import { transportationData } from './data.js';
import { APP_CONFIG } from './config.js';
import { applyLiveLegsToTimeline, clearRouteCaches } from './routing.js';

let session = null;
let scheduleData = { drivers: [], trips: [] };
let selectedRequestId = null;
let myRequests = [];
let myNotifications = [];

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

function formatDateTime(d = new Date()) {
  return d.toLocaleString(document.documentElement.lang === 'ar' ? 'ar-SA' : 'en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

async function syncSheets(showLoader = false) {
  const overlay = document.getElementById('loading-overlay');
  if (showLoader) overlay?.classList.add('active');
  try {
    const data = await fetchSheetData();
    scheduleData = data;
    saveScheduleCache(data.drivers, data.trips);
    syncAccountsFromDrivers(data.drivers);
    showToast(`${t('syncSuccess')} (${data.drivers.length})`, 'success');
    renderSchedule();
    renderDetails();
  } catch (err) {
    console.error('Sheet sync failed', err);
    const cached = loadScheduleCache();
    if (cached?.drivers?.length) scheduleData = { drivers: cached.drivers, trips: cached.trips || [] };
    else scheduleData = { drivers: transportationData.drivers, trips: transportationData.trips };
    showToast(`${t('syncFailed')}: ${err?.message || ''}`, 'error');
    renderSchedule();
    renderDetails();
  } finally {
    overlay?.classList.remove('active');
    updateNotifBadge();
  }
}

function getMyDriver() {
  return findDriverByName(scheduleData.drivers, session.driverName || session.name);
}

function setupRequestForm() {
  const driver = getMyDriver();
  document.getElementById('req-name').value = session.driverName || session.name;
  document.getElementById('req-bus').value = driver?.vehicle || session.vehicle || '';
  document.getElementById('req-datetime').value = formatDateTime();

  document.getElementById('request-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const busNumber = document.getElementById('req-bus').value.trim();
    const message = document.getElementById('req-message').value.trim();
    if (!message) return;

    await createRequest({
      driverLoginId: session.userId,
      driverName: session.driverName || session.name,
      busNumber,
      message
    });

    document.getElementById('req-message').value = '';
    document.getElementById('req-datetime').value = formatDateTime();
    showToast(t('requestSubmitted'), 'success');
    switchTab('myrequests');
  });
}

function statusLabel(status) {
  if (status === 'closed') return t('statusClosed');
  if (status === 'replied') return t('statusReplied');
  return t('statusOpen');
}

function renderMyRequests() {
  const list = document.getElementById('driver-requests-list');
  const requests = myRequests;

  if (requests.length === 0) {
    list.innerHTML = `<div class="empty-panel"><i class="fa-solid fa-inbox"></i><p data-i18n="noRequests">${t('noRequests')}</p></div>`;
    return;
  }

  list.innerHTML = requests.map(r => `
    <div class="request-card glass-panel" data-id="${r.id}">
      <div class="request-card-top">
        <span class="request-bus"><i class="fa-solid fa-bus"></i> ${r.busNumber}</span>
        <span class="badge badge-${r.status === 'open' ? 'warning' : r.status === 'closed' ? 'info' : 'success'}">${statusLabel(r.status)}</span>
      </div>
      <p class="request-preview">${r.message}</p>
      <div class="request-meta">
        <span><i class="fa-solid fa-clock"></i> ${new Date(r.createdAt).toLocaleString()}</span>
        <span><i class="fa-solid fa-comments"></i> ${r.messages.length} ${t('replies')}</span>
      </div>
      <button type="button" class="btn btn-secondary btn-sm open-convo-btn" data-id="${r.id}">
        <i class="fa-solid fa-message"></i> ${t('conversation')}
      </button>
    </div>
  `).join('');

  list.querySelectorAll('.open-convo-btn').forEach(btn => {
    btn.addEventListener('click', () => openConversation(btn.dataset.id));
  });
}

function openConversation(requestId) {
  selectedRequestId = requestId;
  const req = myRequests.find(r => r.id === requestId);
  if (!req) return;

  const box = document.getElementById('conversation-messages');
  box.innerHTML = req.messages.map(m => `
    <div class="msg-bubble ${m.from === 'driver' ? 'msg-mine' : 'msg-other'}">
      <div class="msg-head"><strong>${m.from === 'driver' ? t('you') : m.fromName}</strong>
        <span>${new Date(m.createdAt).toLocaleString()}</span></div>
      <p>${escapeHtml(m.text)}</p>
    </div>
  `).join('');
  box.scrollTop = box.scrollHeight;

  document.getElementById('reply-request-id').value = requestId;
  document.getElementById('conversation-modal').style.display = 'flex';
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function renderSchedule() {
  const driver = getMyDriver();
  const timeline = document.getElementById('driver-timeline');
  if (!driver) {
    timeline.innerHTML = '<p class="empty-panel">—</p>';
    return;
  }

  const schedule = getScheduleForDriver(scheduleData.trips, driver, scheduleData.drivers);
  const trips = schedule.trips;

  let banner = document.getElementById('driver-schedule-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'driver-schedule-banner';
    banner.className = 'schedule-duty-banner';
    timeline.parentElement?.insertBefore(banner, timeline);
  }
  if (schedule.offToday) {
    banner.style.display = 'block';
    banner.className = 'schedule-duty-banner off';
    banner.innerHTML = schedule.replacementDriver
      ? `<i class="fa-solid fa-calendar-xmark"></i> ${t('scheduleOffBanner')} <strong>${schedule.replacementDriver}</strong>`
      : `<i class="fa-solid fa-calendar-xmark"></i> ${t('scheduleOffNoReplacement')}`;
  } else if (schedule.coveringFor?.length) {
    banner.style.display = 'block';
    banner.className = 'schedule-duty-banner cover';
    banner.innerHTML = `<i class="fa-solid fa-user-gear"></i> ${t('scheduleCoverBanner')}: <strong>${schedule.coveringFor.join(', ')}</strong>`;
  } else {
    banner.style.display = 'none';
  }

  if (schedule.offToday || trips.length === 0) {
    timeline.innerHTML = `<div class="empty-timeline-state"><i class="fa-solid fa-calendar-xmark"></i><p>${schedule.offToday ? t('scheduleOffBanner') : t('noTripsToday')}</p></div>`;
    return;
  }

  const labels = {
    availableStandby: t('availableStandby'),
    freeSlot: t('freeSlot'),
    shiftLabel: t('shiftLabel'),
    fldLocation: t('fldLocation'),
    stopLocation: t('stopLocation'),
    stopLocationName: t('stopLocationName'),
    na: t('na'),
    routingNeedsLocation: t('routingNeedsLocation'),
    coveringFor: t('coveringFor')
  };
  trips.forEach((trip, i) => {
    trip._tripIndex = i;
  });
  timeline.innerHTML = trips.map(trip => buildTripTimelineHtml(trip, labels)).join('');
  applyLiveLegsToTimeline(timeline, trips, {
    calculating: t('routingCalculating'),
    needsLocation: t('routingNeedsLocation'),
    routeFailed: t('routingFailed'),
    liveTag: t('routingLiveTag'),
    stopNeedsAddress: t('routingStopNeedsAddress')
  });
}

function renderDetails() {
  const driver = getMyDriver();
  const grid = document.getElementById('driver-details-grid');
  if (!driver) {
    grid.innerHTML = '<p>—</p>';
    return;
  }
  const { textKey } = getDriverDutyStatus(driver);
  const cards = DRIVER_DETAIL_FIELDS.map(f => {
    const val = (driver[f.key] || '').toString().trim();
    if (!val) return '';
    return `
      <div class="detail-card glass-panel">
        <div class="detail-icon ${f.color}"><i class="fa-solid ${f.icon}"></i></div>
        <div class="detail-content">
          <label>${t(f.i18n)}</label>
          <div class="value">${escapeHtml(val)}</div>
        </div>
      </div>`;
  }).filter(Boolean).join('');

  const dutyCard = `
    <div class="detail-card glass-panel">
      <div class="detail-content">
        <label>${t('statOnDuty')}</label>
        <div class="value">${t(textKey)}</div>
      </div>
    </div>`;

  grid.innerHTML = cards + dutyCard || `<p class="empty-panel">${t('noSheetDetails')}</p>`;
}

function switchTab(tab) {
  document.querySelectorAll('.portal-nav-item[data-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.querySelectorAll('.portal-tab').forEach(sec => {
    sec.classList.toggle('active', sec.id === `tab-${tab}`);
  });
}

function renderNotifications() {
  const notifs = myNotifications;
  const list = document.getElementById('notif-list');
  if (notifs.length === 0) {
    list.innerHTML = `<p class="notif-empty" data-i18n="noNotifications">${t('noNotifications')}</p>`;
    return;
  }
  list.innerHTML = notifs.slice(0, 30).map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}" data-id="${n.id}" data-req="${n.requestId || ''}">
      <p>${t(n.messageKey)} ${n.messageParams?.name ? n.messageParams.name : ''}</p>
      <small>${n.preview || ''}</small>
      <span class="notif-time">${new Date(n.createdAt).toLocaleString()}</span>
    </div>
  `).join('');

  list.querySelectorAll('.notif-item').forEach(el => {
    el.addEventListener('click', () => {
      markNotificationRead(el.dataset.id);
      if (el.dataset.req) openConversation(el.dataset.req);
      updateNotifBadge();
      renderNotifications();
    });
  });
}

function updateNotifBadge() {
  const count = getUnreadCountFromList(myNotifications);
  const badge = document.getElementById('notif-badge');
  if (count > 0) {
    badge.textContent = count > 9 ? '9+' : count;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initI18n();
  setupLangToggle();
  initTheme();

  session = requireAuth(['driver']);
  if (!session) return;

  document.getElementById('welcome-name').textContent = `${t('welcomeBack')}, ${session.name}`;
  document.getElementById('logout-btn').addEventListener('click', logout);

  document.getElementById('refresh-routes-btn')?.addEventListener('click', () => {
    clearRouteCaches();
    renderSchedule();
    showToast(t('routingRefreshed'), 'success');
  });

  const cached = loadScheduleCache();
  if (cached) scheduleData = { drivers: cached.drivers, trips: cached.trips };
  else scheduleData = { drivers: transportationData.drivers, trips: transportationData.trips };

  setupRequestForm();
  renderSchedule();
  renderDetails();

  subscribeDriverRequests(session.userId, (list) => {
    myRequests = list;
    renderMyRequests();
    if (selectedRequestId) openConversation(selectedRequestId);
  });

  subscribeNotifications(session.userId, 'driver', (list) => {
    myNotifications = list;
    updateNotifBadge();
    const panel = document.getElementById('notif-panel');
    if (panel?.style.display === 'block') renderNotifications();
  });

  if (isFirebaseEnabled()) {
    initFirebase().then(() => setupPushNotifications(session.userId));
  }

  syncSheets(true);
  setInterval(() => syncSheets(false), APP_CONFIG.SYNC_INTERVAL_MS);

  document.querySelectorAll('.portal-nav-item[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('sync-sheets-btn')?.addEventListener('click', () => syncSheets(true));

  document.getElementById('notif-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const panel = document.getElementById('notif-panel');
    const show = panel.style.display !== 'block';
    panel.style.display = show ? 'block' : 'none';
    if (show) renderNotifications();
  });

  document.getElementById('mark-all-read')?.addEventListener('click', () => {
    markAllNotificationsRead(session.userId, 'driver');
    updateNotifBadge();
    renderNotifications();
  });

  document.addEventListener('click', () => {
    document.getElementById('notif-panel').style.display = 'none';
  });
  document.getElementById('notif-panel')?.addEventListener('click', e => e.stopPropagation());

  document.getElementById('close-conversation')?.addEventListener('click', () => {
    document.getElementById('conversation-modal').style.display = 'none';
  });

  document.getElementById('reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('reply-request-id').value;
    const text = document.getElementById('reply-text').value.trim();
    if (!text) return;
    await addReply(id, { from: 'driver', fromName: session.name, text });
    document.getElementById('reply-text').value = '';
    openConversation(id);
  });

  document.addEventListener('fcmMessage', () => updateNotifBadge());

  document.addEventListener('languageChanged', () => {
    applyTranslations();
    renderMyRequests();
    renderDetails();
    renderSchedule();
  });
});
