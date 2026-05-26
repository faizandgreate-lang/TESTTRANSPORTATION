import { transportationData } from './data.js';
import {
  getNormalizedName,
  getDriverDutyStatus,
  getScheduleForDriver,
  getPrimaryDriversCoveredBy,
  DRIVER_DETAIL_FIELDS,
  fetchSheetData,
  saveScheduleCache,
  buildTripTimelineHtml,
  hashScheduleData
} from './sheets.js';
import { notifyScheduleChangeIfNew } from './requests.js';
import { t, getLang, dutyStatusLabel } from './i18n.js';
import { syncAccountsFromDrivers } from './auth.js';
import { applyLiveLegsToTimeline, clearRouteCaches } from './routing.js';

// Application State
let appState = {
  drivers: [],
  trips: [],
  selectedDriver: null,
  searchQuery: '',
  theme: 'dark'
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  updateStats();
  renderDriverList();
  displayCurrentDate();
  initTheme();
  document.addEventListener('languageChanged', onLanguageChanged);
  syncWithGoogleSheets(true);
});

function onLanguageChanged() {
  displayCurrentDate();
  updateStats();
  renderDriverList();
  if (appState.selectedDriver) {
    selectDriver(appState.selectedDriver);
  } else {
    applyHubStaticTranslations();
  }
}

function applyHubStaticTranslations() {
  const empty = document.getElementById('empty-state');
  if (empty && empty.style.display !== 'none') {
    /* empty state uses data-i18n — reapplied by index inline script */
  }
}

// Load data (prefer localStorage, fallback to data.js)
function loadData() {
  const cachedData = localStorage.getItem('carepro_schedule_data');
  if (cachedData) {
    try {
      const parsed = JSON.parse(cachedData);
      if (Array.isArray(parsed.drivers) && parsed.drivers.length > 0) {
        appState.drivers = parsed.drivers;
        appState.trips = Array.isArray(parsed.trips) ? parsed.trips : [];
        return;
      }
    } catch (e) {
      console.error('Failed to parse cached schedule data', e);
      localStorage.removeItem('carepro_schedule_data');
    }
  }

  appState.drivers = [...transportationData.drivers];
  appState.trips = [...transportationData.trips];
}

// Save data to localStorage
function saveToCache(drivers, trips) {
  localStorage.setItem('carepro_schedule_data', JSON.stringify({ drivers, trips }));
}

// Display the current date at the top of the hub
function displayCurrentDate() {
  const dateDisplayEl = document.getElementById('current-date-display');
  if (dateDisplayEl) {
    const now = new Date();
    const locale = getLang() === 'ar' ? 'ar-SA' : 'en-US';
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateDisplayEl.textContent = now.toLocaleDateString(locale, options);
  }
}

// Setup Event Listeners
function setupEventListeners() {
  // Search Input Handler
  const searchInput = document.getElementById('driver-search');
  const clearBtn = document.getElementById('clear-search');
  
  searchInput.addEventListener('input', (e) => {
    appState.searchQuery = e.target.value.trim().toLowerCase();
    if (appState.searchQuery) {
      clearBtn.style.display = 'block';
    } else {
      clearBtn.style.display = 'none';
    }
    handleSearch();
  });
  
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    appState.searchQuery = '';
    clearBtn.style.display = 'none';
    hideClientResults();
    renderDriverList();
    searchInput.focus();
  });

  // Close client results panel
  const closeClientBtn = document.getElementById('close-client-results');
  if (closeClientBtn) {
    closeClientBtn.addEventListener('click', () => {
      hideClientResults();
    });
  }
  
  // Theme Toggle Handler
  const themeToggleBtn = document.getElementById('theme-toggle');
  themeToggleBtn.addEventListener('click', toggleTheme);
  
  // Sync Sheets Button Handler
  document.getElementById('sync-sheets-btn')?.addEventListener('click', () => syncWithGoogleSheets(true));

  // Tab switching logic for Hub
  const btnSchedule = document.getElementById('tab-btn-schedule');
  const btnAnnouncements = document.getElementById('tab-btn-announcements');
  const viewSchedule = document.getElementById('hub-schedule-view');
  const viewAnnouncements = document.getElementById('hub-announcements-view');

  if (btnSchedule && btnAnnouncements && viewSchedule && viewAnnouncements) {
    btnSchedule.addEventListener('click', () => {
      btnSchedule.classList.replace('btn-secondary', 'btn-primary');
      btnAnnouncements.classList.replace('btn-primary', 'btn-secondary');
      viewSchedule.style.display = 'flex';
      viewAnnouncements.style.display = 'none';
    });
    btnAnnouncements.addEventListener('click', () => {
      btnAnnouncements.classList.replace('btn-secondary', 'btn-primary');
      btnSchedule.classList.replace('btn-primary', 'btn-secondary');
      viewAnnouncements.style.display = 'flex';
      viewSchedule.style.display = 'none';
    });
  }

  document.getElementById('refresh-routes-btn')?.addEventListener('click', () => {
    clearRouteCaches();
    if (appState.selectedDriver) {
      renderTripSchedule(appState.selectedDriver);
      showToast(t('routingRefreshed'), 'success');
    }
  });

  // Mobile Back Button Handler
  const backBtn = document.getElementById('back-to-list-btn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      // New hub layout: switch to list view on small screens.
      if (window.matchMedia && window.matchMedia('(max-width: 920px)').matches) {
        document.body.classList.add('hub-list');
      }
    });
  }

  // Hub layout mode: on small screens start with list visible.
  if (window.matchMedia && window.matchMedia('(max-width: 920px)').matches) {
    document.body.classList.add('hub-list');
  }
}

// Unified search handler — searches both drivers AND clients
function handleSearch() {
  const q = appState.searchQuery;
  
  if (!q) {
    hideClientResults();
    renderDriverList();
    return;
  }
  
  // 1. Check if query matches any driver names, vehicles, day off, etc.
  const driverMatches = appState.drivers.filter(driver => {
    return driver.driver.toLowerCase().includes(q) ||
           driver.vehicle.toLowerCase().includes(q) ||
           driver.dayOff.toLowerCase().includes(q) ||
           driver.replacement.toLowerCase().includes(q) ||
           (driver.iqama && driver.iqama.includes(q));
  });
  
  // 2. Check if query matches any client names in trips
  const clientMatches = [];
  appState.trips.forEach(trip => {
    trip.tasks.forEach(task => {
      if (task.client && task.client !== 'FREE' && (
        task.client.toLowerCase().includes(q) ||
        (task.location && task.location.toLowerCase().includes(q))
      )) {
        clientMatches.push({
          client: task.client,
          location: task.location || '',
          shift: task.shift,
          time: trip.time,
          driver: trip.driver
        });
      }
    });
  });
  
  // 3. Render both results
  renderDriverList(); // This already filters by appState.searchQuery
  
  if (clientMatches.length > 0) {
    showClientResults(clientMatches);
  } else if (driverMatches.length === 0) {
    // No driver match either — show "no results" in client panel
    showClientResults([]);
  } else {
    hideClientResults();
  }
}

// Show client search results panel
function showClientResults(matches) {
  const container = document.getElementById('client-results');
  const list = document.getElementById('client-results-list');
  if (!container || !list) return;
  
  container.style.display = 'block';
  list.innerHTML = '';
  
  if (matches.length === 0) {
    list.innerHTML = `
      <div class="client-no-results">
        <i class="fa-solid fa-magnifying-glass"></i>
        ${t('noMatchingClients')}
      </div>
    `;
    return;
  }
  
  // Group matches by client name
  const grouped = {};
  matches.forEach(m => {
    const key = m.client.toUpperCase();
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(m);
  });
  
  Object.keys(grouped).forEach(clientName => {
    const trips = grouped[clientName];
    
    trips.forEach(trip => {
      // Determine shift badge styling
      const shiftLower = (trip.shift || '').toLowerCase();
      let badgeClass = 'send';
      let badgeText = trip.shift || 'General';
      if (shiftLower.includes('send') && shiftLower.includes('bring')) {
        badgeClass = 'both';
      } else if (shiftLower.includes('bring')) {
        badgeClass = 'bring';
      }
      
      const card = document.createElement('div');
      card.className = 'client-trip-card';
      card.innerHTML = `
        <div class="client-trip-top">
          <span class="client-trip-client">${trip.client}</span>
          <span class="client-trip-shift-badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="client-trip-details">
          <span class="client-trip-tag"><i class="fa-solid fa-user"></i> ${t('driverLabel')}: <strong>${trip.driver}</strong></span>
          <span class="client-trip-tag"><i class="fa-solid fa-clock"></i> ${t('timeLabel')}: <strong>${trip.time}</strong></span>
          ${trip.location ? `<span class="client-trip-tag"><i class="fa-solid fa-location-dot"></i> ${trip.location}</span>` : ''}
        </div>
      `;
      
      // Click to select the driver and view their full schedule
      card.addEventListener('click', () => {
        const driverObj = appState.drivers.find(d => getNormalizedName(d.driver) === getNormalizedName(trip.driver));
        if (driverObj) {
          selectDriver(driverObj);
        }
      });
      
      list.appendChild(card);
    });
  });
}

// Hide client search results panel
function hideClientResults() {
  const container = document.getElementById('client-results');
  if (container) container.style.display = 'none';
}

// Theme setup & toggling
function initTheme() {
  const savedTheme = localStorage.getItem('carepro_theme') || 'dark';
  appState.theme = savedTheme;
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon();
}

function toggleTheme() {
  appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', appState.theme);
  localStorage.setItem('carepro_theme', appState.theme);
  updateThemeIcon();
  showToast(appState.theme === 'dark' ? t('themeDark') : t('themeLight'), 'info');
}

function updateThemeIcon() {
  const themeIcon = document.querySelector('#theme-toggle i');
  if (themeIcon) {
    if (appState.theme === 'dark') {
      themeIcon.className = 'fa-solid fa-sun';
    } else {
      themeIcon.className = 'fa-solid fa-moon';
    }
  }
}

// Update stats cards in the sidebar
function updateStats() {
  const totalEl = document.getElementById('stat-total');
  const dutyEl = document.getElementById('stat-duty');
  const offEl = document.getElementById('stat-off');
  
  let total = appState.drivers.length;
  let onDuty = 0;
  let offDuty = 0;
  
  appState.drivers.forEach(driver => {
    const { status } = getDriverDutyStatus(driver);
    if (status === 'ON_DUTY') {
      onDuty++;
    } else {
      offDuty++;
    }
  });
  
  if (totalEl) totalEl.textContent = total;
  if (dutyEl) dutyEl.textContent = onDuty;
  if (offEl) offEl.textContent = offDuty;
}

// Render driver sidebar list
function renderDriverList() {
  const driverListEl = document.getElementById('driver-list');
  if (!driverListEl) return;
  
  driverListEl.innerHTML = '';
  
  const filteredDrivers = appState.drivers.filter(driver => {
    const q = appState.searchQuery;
    if (!q) return true;
    
    return driver.driver.toLowerCase().includes(q) ||
           driver.vehicle.toLowerCase().includes(q) ||
           driver.dayOff.toLowerCase().includes(q) ||
           driver.replacement.toLowerCase().includes(q) ||
           (driver.iqama && driver.iqama.includes(q));
  });
  
  if (filteredDrivers.length === 0) {
    driverListEl.innerHTML = `
      <div class="empty-list-state">
        <i class="fa-solid fa-user-slash"></i>
        <p>${t('noDriversFound')}</p>
      </div>
    `;
    return;
  }
  
  filteredDrivers.forEach(driver => {
    const isSelected = appState.selectedDriver && getNormalizedName(appState.selectedDriver.driver) === getNormalizedName(driver.driver);
    const { status } = getDriverDutyStatus(driver);
    const covering = getPrimaryDriversCoveredBy(driver, appState.drivers);
    
    // Get driver initials for avatar
    const initials = driver.driver
      .split('/')
      .map(part => part.trim().substring(0, 1))
      .join('')
      .substring(0, 2)
      .toUpperCase();
      
    const card = document.createElement('div');
    card.className = `driver-item-card ${isSelected ? 'active' : ''}`;
    card.innerHTML = `
      <div class="driver-item-avatar">${initials}</div>
      <div class="driver-item-info">
        <div class="driver-item-name">${driver.driver}</div>
        <div class="driver-item-meta">
          <span><i class="fa-solid fa-car"></i> ${driver.vehicle || t('noVehicle')}</span>
          <span><i class="fa-solid fa-calendar-day"></i> ${driver.dayOff || t('none')}</span>
        </div>
      </div>
      <div class="driver-item-status">
        <span class="badge ${status === 'ON_DUTY' ? (covering.length ? 'badge-info' : 'badge-success') : 'badge-warning'}">
          ${status === 'OFF_DUTY' ? dutyStatusLabel(status) : covering.length ? t('badgeCovering') : dutyStatusLabel(status)}
        </span>
      </div>
    `;
    
    card.addEventListener('click', () => selectDriver(driver));
    driverListEl.appendChild(card);
  });
}

// Select a driver and display details
function selectDriver(driver) {
  appState.selectedDriver = driver;
  // New hub layout: on small screens, switch to details view.
  if (window.matchMedia && window.matchMedia('(max-width: 920px)').matches) {
    document.body.classList.remove('hub-list');
  }
  
  // Highlight in sidebar
  renderDriverList();
  
  // Hide empty state and show details
  document.getElementById('empty-state').style.display = 'none';
  const displayEl = document.getElementById('content-display');
  displayEl.style.display = 'block';
  displayEl.style.animation = 'none';
  void displayEl.offsetWidth; // Trigger reflow to restart animation
  displayEl.style.animation = 'fadeIn 0.3s ease-out forwards';
  
  // Set Profile Avatar and Name
  const initials = driver.driver
    .split('/')
    .map(part => part.trim().substring(0, 1))
    .join('')
    .substring(0, 2)
    .toUpperCase();
  document.getElementById('driver-avatar').textContent = initials;
  document.getElementById('driver-name').textContent = driver.driver;
  
  // Status Badge
  const statusBadge = document.getElementById('driver-status-badge');
  const duty = getDriverDutyStatus(driver);
  const schedule = getScheduleForDriver(appState.trips, driver, appState.drivers);
  statusBadge.className = `profile-status-badge ${duty.status === 'ON_DUTY' ? 'active' : 'resting'}`;
  if (duty.status === 'OFF_DUTY' && duty.replacement) {
    statusBadge.innerHTML = `<i class="fa-solid fa-circle-pause"></i> <span>${t('offDutyReplacement')} <strong>${duty.replacement}</strong></span>`;
  } else {
    statusBadge.innerHTML = `<i class="fa-solid ${duty.status === 'ON_DUTY' ? 'fa-circle-check' : 'fa-circle-pause'}"></i> <span>${t(duty.textKey)}</span>`;
  }

  const coverPill = document.getElementById('pill-covering');
  if (coverPill) {
    if (schedule.coveringFor?.length) {
      coverPill.style.display = 'inline-flex';
      coverPill.querySelector('strong').textContent = schedule.coveringFor.join(', ');
    } else {
      coverPill.style.display = 'none';
    }
  }
  
  document.getElementById('pill-iqama').textContent = driver.iqama || t('na');
  document.getElementById('pill-vehicle').textContent = driver.vehicle || t('na');
  document.getElementById('pill-dayoff').textContent = driver.dayOff || t('none');

  renderDriverDetailsGrid(driver);
  renderTripSchedule(driver);

  // Smoothly bring details into view on mobile.
  const detailsTop = document.getElementById('content-display');
  if (window.matchMedia && window.matchMedia('(max-width: 768px)').matches && detailsTop) {
    detailsTop.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderDriverDetailsGrid(driver) {
  const grid = document.getElementById('details-grid');
  if (!grid) return;

  const na = t('na');
  grid.innerHTML = DRIVER_DETAIL_FIELDS.map(f => {
    const val = (driver[f.key] || '').toString().trim();
    if (!val) return '';
    return `
      <div class="detail-card glass-panel">
        <div class="detail-icon ${f.color}">
          <i class="fa-solid ${f.icon}"></i>
        </div>
        <div class="detail-content">
          <label>${t(f.i18n)}</label>
          <div class="value">${val}</div>
        </div>
      </div>
    `;
  }).join('');

  if (!grid.innerHTML.trim()) {
    grid.innerHTML = `<p class="empty-panel">${t('noSheetDetails')}</p>`;
  }
}

function tripDisplayLabels() {
  return {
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
}

function parseTimeValue(timeStr) {
  const parts = timeStr.match(/(\d+):(\d+):?(\d+)?\s*(AM|PM)/i);
  if (!parts) return 0;
  let hours = parseInt(parts[1], 10);
  const minutes = parseInt(parts[2], 10);
  const isPM = parts[4].toUpperCase() === 'PM';
  if (isPM && hours < 12) hours += 12;
  if (!isPM && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function renderScheduleBanner(schedule) {
  const banner = document.getElementById('schedule-duty-banner');
  if (!banner) return;
  if (schedule.offToday) {
    banner.style.display = 'block';
    banner.className = 'schedule-duty-banner off';
    if (schedule.replacementDriver) {
      banner.innerHTML = `<i class="fa-solid fa-calendar-xmark"></i> ${t('scheduleOffBanner')} <strong>${schedule.replacementDriver}</strong>`;
    } else {
      banner.innerHTML = `<i class="fa-solid fa-calendar-xmark"></i> ${t('scheduleOffNoReplacement')}`;
    }
    return;
  }
  if (schedule.coveringFor?.length) {
    banner.style.display = 'block';
    banner.className = 'schedule-duty-banner cover';
    banner.innerHTML = `<i class="fa-solid fa-user-gear"></i> ${t('scheduleCoverBanner')}: <strong>${schedule.coveringFor.join(', ')}</strong>`;
    return;
  }
  banner.style.display = 'none';
  banner.innerHTML = '';
}

// Render schedule timeline (own trips + replacement coverage per day off rules)
function renderTripSchedule(driver) {
  const timelineEl = document.getElementById('schedule-timeline');
  const countEl = document.getElementById('schedule-count');
  if (!timelineEl) return;

  const schedule = getScheduleForDriver(appState.trips, driver, appState.drivers);
  renderScheduleBanner(schedule);

  const driverTrips = schedule.trips;

  const actualTripsCount = driverTrips.filter(
    tr => tr.tasks.length > 0 && tr.tasks[0].client !== 'FREE'
  ).length;
  const countParts = [`${actualTripsCount} ${t('tripsCountLabel')}`];
  if (schedule.coverTripCount > 0) {
    countParts.push(`(${schedule.coverTripCount} ${t('coveringFor').toLowerCase()})`);
  }
  countEl.textContent = countParts.join(' ');

  if (schedule.offToday || driverTrips.length === 0) {
    timelineEl.innerHTML = `
      <div class="empty-timeline-state">
        <i class="fa-solid fa-calendar-xmark"></i>
        <p>${schedule.offToday ? t('scheduleOffBanner') + (schedule.replacementDriver ? ` ${schedule.replacementDriver}` : '') : t('noTripsAssigned')}</p>
      </div>`;
    return;
  }

  const sortedTrips = [...driverTrips];
  sortedTrips.forEach((trip, i) => {
    trip._tripIndex = i;
  });
  const labels = tripDisplayLabels();
  timelineEl.innerHTML = sortedTrips.map(trip => buildTripTimelineHtml(trip, labels)).join('');
  applyLiveLegsToTimeline(timelineEl, sortedTrips, {
    calculating: t('routingCalculating'),
    needsLocation: t('routingNeedsLocation'),
    routeFailed: t('routingFailed'),
    liveTag: t('routingLiveTag'),
    stopNeedsAddress: t('routingStopNeedsAddress')
  });
}

// Fetch and Sync Google Sheet data live
async function syncWithGoogleSheets(isInitialLoad = false) {
  const syncBtn = document.getElementById('sync-sheets-btn');
  const syncBtnText = syncBtn ? syncBtn.querySelector('span') : null;
  const syncBtnIcon = syncBtn ? syncBtn.querySelector('i') : null;
  const loadingOverlay = document.getElementById('loading-overlay');
  
  if (syncBtn) syncBtn.disabled = true;
  if (syncBtnIcon) syncBtnIcon.className = 'fa-solid fa-arrows-rotate fa-spin';
  if (syncBtnText) syncBtnText.textContent = t('syncing');
  
  if (loadingOverlay) loadingOverlay.classList.add('active');
  
  showToast(isInitialLoad ? t('connectingSheets') : t('syncing'), 'info');
  
  try {
    const { drivers: parsedDrivers, trips: parsedTrips } = await fetchSheetData();

    if (parsedTrips && parsedTrips.length > 0) {
      const hash = hashScheduleData(parsedDrivers, parsedTrips);
      notifyScheduleChangeIfNew(hash).catch(e => console.warn('Schedule notify error', e));
    }

    appState.drivers = parsedDrivers;
    appState.trips = parsedTrips.length > 0 ? parsedTrips : appState.trips;

    saveToCache(parsedDrivers, appState.trips);
    syncAccountsFromDrivers(parsedDrivers);
    updateStats();

    if (appState.selectedDriver) {
      const updated = parsedDrivers.find(d => getNormalizedName(d.driver) === getNormalizedName(appState.selectedDriver.driver));
      if (updated) {
        selectDriver(updated);
      } else {
        appState.selectedDriver = null;
        document.getElementById('empty-state').style.display = 'flex';
        document.getElementById('content-display').style.display = 'none';
        // New hub layout: return to list on small screens
        if (window.matchMedia && window.matchMedia('(max-width: 920px)').matches) {
          document.body.classList.add('hub-list');
        }
      }
    }

    renderDriverList();
    const msg = parsedTrips.length > 0
      ? `${t('syncSuccess')} (${parsedDrivers.length} ${t('driver')}, ${parsedTrips.length} ${t('trips')})`
      : `${t('syncSuccess')} — ${parsedDrivers.length} ${t('driver')} (${t('tripsSyncWarn')})`;
    showToast(msg, parsedTrips.length > 0 ? 'success' : 'warning');
  } catch (error) {
    console.error('Sync failed:', error);
    if (appState.drivers.length === 0) {
      appState.drivers = [...transportationData.drivers];
      appState.trips = [...transportationData.trips];
      renderDriverList();
      updateStats();
    }
    const detail = error?.message ? `: ${error.message}` : '';
    showToast(`${t('syncFailed')}${detail}`, 'error');
  } finally {
    if (syncBtn) syncBtn.disabled = false;
    if (syncBtnIcon) syncBtnIcon.className = 'fa-solid fa-arrows-rotate';
    if (syncBtnText) syncBtnText.textContent = t('syncSheets');
    if (loadingOverlay) loadingOverlay.classList.remove('active');
  }
}

// Toast notification helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'error') iconClass = 'fa-circle-exclamation';
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  
  // Automatically remove toast after 3.5 seconds
  setTimeout(() => {
    toast.style.animation = 'none'; // reset animation to hide
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    toast.style.transition = 'all 0.3s ease-out';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}
