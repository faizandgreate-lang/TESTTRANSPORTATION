import { initI18n, setupLangToggle, t, applyTranslations } from './i18n.js';
import { requireAuth, logout, syncAccountsFromDrivers, getAccounts } from './auth.js';
import {
  addReply, closeRequest, subscribeAllRequests, subscribeNotifications,
  getUnreadCountFromList, markNotificationRead, markAllNotificationsRead,
  notifyScheduleChangeIfNew, createAdminMessage
} from './requests.js';
import { isFirebaseEnabled, initFirebase, setupPushNotifications, fbGetLocations } from './firebase.js';
import { fetchSheetData, loadScheduleCache, saveScheduleCache, hashScheduleData } from './sheets.js';
import { transportationData } from './data.js';
import { APP_CONFIG } from './config.js';
import * as DutyLog from './duty-log.js';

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

  const replyForm = document.getElementById('admin-reply-form');
  const closedBanner = document.getElementById('closed-conversation-banner');
  if (req.status === 'closed') {
    replyForm.style.display = 'none';
    if (closedBanner) closedBanner.style.display = 'block';
  } else {
    replyForm.style.display = 'flex';
    if (closedBanner) closedBanner.style.display = 'none';
  }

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

// --- LOCATION TRACKING ---
window.fetchDriverLocation = async function(loginId) {
  const btn = document.getElementById(`btn-loc-${loginId}`);
  if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
  
  let locData = null;
  const now = Date.now();
  
  if (isFirebaseEnabled()) {
    try {
      const fbLocs = await fbGetLocations();
      const found = fbLocs.find(d => d.userId.toLowerCase() === loginId.toLowerCase());
      if (found) locData = found;
    } catch (e) {
      console.warn('Firebase location fetch failed', e);
    }
  } else {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key === `carepro_driver_location_${loginId}`) {
        try {
          locData = JSON.parse(localStorage.getItem(key));
          const nameData = localStorage.getItem(`carepro_driver_location_name_${loginId}`);
          if (nameData) locData.name = nameData;
        } catch(e) {}
      }
    }
  }

  const detailsEl = document.getElementById(`loc-details-${loginId}`);
  if (detailsEl) {
    if (locData) {
      const minsAgo = Math.floor((now - locData.timestamp) / 60000);
      const isActive = minsAgo < 5;
      const statusIcon = isActive ? '<i class="fa-solid fa-satellite-dish" style="color:var(--success)"></i>' : '<i class="fa-solid fa-clock" style="color:var(--warning)"></i>';
      const timeText = minsAgo === 0 ? 'Just now' : `${minsAgo} min ago`;
      const nameText = locData.name || `${locData.lat.toFixed(4)}, ${locData.lon.toFixed(4)}`;
      
      detailsEl.innerHTML = `
        <div style="margin-top:8px; font-size:0.85rem; color:var(--text-muted)">
          <div style="margin-bottom:4px;"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(nameText)}</div>
          <div>${statusIcon} Last updated: ${timeText}</div>
        </div>
      `;
      detailsEl.style.display = 'block';
    } else {
      detailsEl.innerHTML = `<div style="margin-top:8px; font-size:0.85rem; color:var(--warning)"><i class="fa-solid fa-triangle-exclamation"></i> No location data available</div>`;
      detailsEl.style.display = 'block';
    }
  }
  
  if (btn) btn.innerHTML = 'Get Location';
};

async function renderDriverLocations() {
  const list = document.getElementById('driver-locations-list');
  if (!list) return;

  const drivers = getAccounts();

  if (drivers.length === 0) {
    list.innerHTML = `<div class="empty-panel"><p>${t('na')}</p></div>`;
    return;
  }

  list.innerHTML = drivers.map(d => `
    <div class="driver-location-card" style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <strong>${escapeHtml(d.driverName)}</strong>
          <div style="font-size:0.8rem; color:var(--text-muted)">ID: ${escapeHtml(d.loginId.toUpperCase())}</div>
        </div>
        <button id="btn-loc-${d.loginId}" class="btn btn-sm btn-secondary" onclick="window.fetchDriverLocation('${d.loginId}')" data-i18n="getLocation">Get Location</button>
      </div>
      <div id="loc-details-${d.loginId}" style="display:none; padding-top:8px; border-top:1px solid var(--border-light);"></div>
    </div>
  `).join('');
  applyTranslations(); // apply translations for any new elements
}

// --- DUTY LOGS ---
let adminDlMonth = new Date().getMonth();
let adminDlYear = new Date().getFullYear();

async function renderAdminDutyLogs() {
  const select = document.getElementById('admin-dl-driver-select');
  const driverId = select.value;
  const tbody = document.getElementById('admin-dl-tbody');
  
  if (!driverId) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center">${t('selectDriverToView')}</td></tr>`;
    return;
  }

  const driverName = select.options[select.selectedIndex].text;
  const logs = await DutyLog.getDriverDutyLogs(driverId, adminDlMonth, adminDlYear, driverName);
  
  if (logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center">${t('noSheetDetails')}</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map(l => `
    <tr>
      <td>${l.date}</td>
      <td>${l.startDutyTime}</td>
      <td>${l.finishDutyTime || '-'}</td>
      <td>${l.busNumber}</td>
      <td>${l.busTakenFrom || '-'}</td>
      <td>${l.busDeliveredTo || '-'}</td>
      <td>${escapeHtml(l.notes || '-')}</td>
    </tr>
  `).join('');
}

async function initAdminDutyLogs() {
  const select = document.getElementById('admin-dl-driver-select');
  const drivers = getAccounts();
  
  if (drivers.length > 0) {
    select.innerHTML = `<option value="">${t('selectDriver')}</option>` + 
      drivers.map(d => `<option value="${d.loginId}">${escapeHtml(d.driverName)}</option>`).join('');
  }

  select.addEventListener('change', renderAdminDutyLogs);

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const updateMonthTitle = () => {
    const el = document.getElementById('admin-dl-month-title');
    if (el) el.textContent = `${monthNames[adminDlMonth]} ${adminDlYear}`;
  };

  document.getElementById('admin-dl-prev-month')?.addEventListener('click', () => {
    adminDlMonth--;
    if (adminDlMonth < 0) { adminDlMonth = 11; adminDlYear--; }
    updateMonthTitle();
    renderAdminDutyLogs();
  });

  document.getElementById('admin-dl-next-month')?.addEventListener('click', () => {
    adminDlMonth++;
    if (adminDlMonth > 11) { adminDlMonth = 0; adminDlYear++; }
    updateMonthTitle();
    renderAdminDutyLogs();
  });

  updateMonthTitle();
}

async function syncSheets(showLoader = false) {
  const overlay = document.getElementById('loading-overlay');
  if (showLoader) overlay?.classList.add('active');
  try {
    const { drivers, trips } = await fetchSheetData();
    if (trips && trips.length > 0) {
      const hash = hashScheduleData(drivers, trips);
      notifyScheduleChangeIfNew(hash).catch(e => console.warn('Schedule notify error', e));
    }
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
  
  initAdminDutyLogs();
  renderDriverLocations();

  // Admin Message Modal Logic
  const msgModal = document.getElementById('admin-msg-modal');
  document.getElementById('send-admin-msg-btn')?.addEventListener('click', () => {
    const select = document.getElementById('admin-msg-driver');
    if (select) {
      const drivers = getAccounts();
      select.innerHTML = `<option value="">--</option>` + 
        drivers.map(d => `<option value="${d.loginId}">${escapeHtml(d.driverName)}</option>`).join('');
    }
    if (msgModal) msgModal.style.display = 'flex';
  });
  
  document.getElementById('close-admin-msg-modal')?.addEventListener('click', () => {
    if (msgModal) msgModal.style.display = 'none';
  });

  document.getElementById('admin-msg-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const driverId = document.getElementById('admin-msg-driver').value;
    const text = document.getElementById('admin-msg-text').value.trim();
    if (!driverId || !text) return;

    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    try {
      await createAdminMessage(driverId, text);
      document.getElementById('admin-msg-text').value = '';
      if (msgModal) msgModal.style.display = 'none';
      showToast(t('messageSent') || 'Message sent successfully', 'success');
    } catch (err) {
      console.error(err);
      showToast('Error sending message', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById('sync-sheets-btn')?.addEventListener('click', () => syncSheets(true));
  document.getElementById('export-data-btn')?.addEventListener('click', exportAllData);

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

// --- EXPORT DATA FUNCTION ---
async function exportAllData() {
  const btn = document.getElementById('export-data-btn');
  const icon = btn.querySelector('i');
  if (btn) btn.disabled = true;
  if (icon) icon.className = 'fa-solid fa-spinner fa-spin';

  try {
    const exportData = {
      timestamp: new Date().toISOString(),
      scheduleData: loadScheduleCache() || {},
      requests: allRequests,
      dutyLogs: await DutyLog.getAllDutyLogs(),
      locations: []
    };

    // Gather locations (Firebase or Local)
    if (isFirebaseEnabled()) {
      try {
        exportData.locations = await fbGetLocations();
      } catch (e) {
        console.warn('Firebase locations fetch failed for export', e);
      }
    } else {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key.startsWith('carepro_driver_location_') && !key.includes('_name_')) {
          try {
            exportData.locations.push(JSON.parse(localStorage.getItem(key)));
          } catch(e) {}
        }
      }
    }

    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carepro_export_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Data exported successfully', 'success');
  } catch (err) {
    console.error('Export failed', err);
    showToast('Failed to export data', 'error');
  } finally {
    if (btn) btn.disabled = false;
    if (icon) icon.className = 'fa-solid fa-file-export';
  }
}
