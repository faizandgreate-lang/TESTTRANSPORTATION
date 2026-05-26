import { getDriverSheetUrls, getTripSheetUrls } from './config.js';

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

/** Map sheet header text → internal field key */
const HEADER_MAP = {
  'start point': 'startPoint',
  'end point': 'endPoint',
  'start time': 'startTime',
  'end time time': 'endTime',
  'end time': 'endTime',
  'time': 'timeCol',
  'driver': 'driver',
  'iqama': 'iqama',
  'vehicle': 'vehicle',
  'day off': 'dayOff',
  'replacement': 'replacement',
  'scheduled stops': 'scheduledStops',
  'scheduled trips': 'scheduledTrips',
  'estimated distance': 'estimatedDistance',
  'estimated duration': 'estimatedDuration',
  'required documents': 'requiredDocuments',
  'nationality': 'nationality',
  'date of joining': 'dateOfJoining',
  'estimated fuel consumption': 'estimatedFuel',
  'actual fuel consumption': 'actualFuel',
  'driver contact info': 'contactInfo',
  'contact': 'contactInfo',
  'contact info': 'contactInfo',
  'phone': 'contactInfo',
  'mobile': 'contactInfo',
  'driver phone': 'contactInfo',
  'liscence number': 'licenseNumber',
  'license number': 'licenseNumber',
  'license expiry': 'licenseExpiry',
  'vacation plan': 'vacationPlan',
  'vacation days': 'vacationDays',
  'last service date': 'lastServiceDate',
  'next service due': 'nextServiceDue',
  'id': 'customId',
  'pw': 'customPw'
};

/** Fields shown on hub / driver details (matches Drive Schedule Tab columns) */
export const DRIVER_DETAIL_FIELDS = [
  { key: 'startTime', i18n: 'fldStartTime', icon: 'fa-clock', color: 'bg-purple' },
  { key: 'endTime', i18n: 'fldEndTime', icon: 'fa-clock', color: 'bg-purple' },
  { key: 'iqama', i18n: 'iqama', icon: 'fa-fingerprint', color: 'bg-info' },
  { key: 'vehicle', i18n: 'vehicle', icon: 'fa-car', color: 'bg-success' },
  { key: 'dayOff', i18n: 'dayOff', icon: 'fa-calendar-minus', color: 'bg-warning' },
  { key: 'replacement', i18n: 'replacement', icon: 'fa-user-gear', color: 'bg-purple' },
  { key: 'nationality', i18n: 'fldNationality', icon: 'fa-globe', color: 'bg-success' },
  { key: 'dateOfJoining', i18n: 'fldDateOfJoining', icon: 'fa-calendar-plus', color: 'bg-success' },
  { key: 'estimatedFuel', i18n: 'fldEstimatedFuel', icon: 'fa-gas-pump', color: 'bg-danger' },
  { key: 'actualFuel', i18n: 'fldActualFuel', icon: 'fa-gas-pump', color: 'bg-danger' },
  { key: 'contactInfo', i18n: 'fldContactInfo', icon: 'fa-phone', color: 'bg-info' },
  { key: 'licenseNumber', i18n: 'fldLicenseNumber', icon: 'fa-id-card', color: 'bg-warning' },
  { key: 'licenseExpiry', i18n: 'fldLicenseExpiry', icon: 'fa-calendar-xmark', color: 'bg-warning' },
  { key: 'vacationPlan', i18n: 'vacation', icon: 'fa-plane-departure', color: 'bg-teal' },
  { key: 'vacationDays', i18n: 'fldVacationDays', icon: 'fa-calendar-days', color: 'bg-teal' },
  { key: 'lastServiceDate', i18n: 'fldLastService', icon: 'fa-screwdriver-wrench', color: 'bg-danger' },
  { key: 'nextServiceDue', i18n: 'fldNextService', icon: 'fa-wrench', color: 'bg-danger' },
  { key: 'startPoint', i18n: 'fldStartPoint', icon: 'fa-location-dot', color: 'bg-info' },
  { key: 'endPoint', i18n: 'fldEndPoint', icon: 'fa-flag-checkered', color: 'bg-info' },
  { key: 'scheduledStops', i18n: 'fldScheduledStops', icon: 'fa-map-pin', color: 'bg-teal' },
  { key: 'scheduledTrips', i18n: 'fldScheduledTrips', icon: 'fa-route', color: 'bg-teal' },
  { key: 'estimatedDistance', i18n: 'fldEstimatedDistance', icon: 'fa-road', color: 'bg-info' },
  { key: 'estimatedDuration', i18n: 'fldEstimatedDuration', icon: 'fa-hourglass', color: 'bg-info' },
  { key: 'requiredDocuments', i18n: 'fldRequiredDocuments', icon: 'fa-file-lines', color: 'bg-warning' }
];

export function getNormalizedName(name) {
  const upper = (name || '').trim().toUpperCase();
  if (upper === 'ABDUL RAZAKH' || upper === 'ABDUL RASSAK' || upper === 'ABDUL RAZAK') {
    return 'ABDUL RASSAK';
  }
  return upper;
}

export function getTodayWeekday() {
  return WEEKDAYS[new Date().getDay()];
}

export function isNoReplacement(name) {
  const n = getNormalizedName(name || '');
  return !n || n === 'NO ONE' || n === 'NONE' || n === 'NA';
}

export function isDriverOffToday(driver, weekday = getTodayWeekday()) {
  if (!driver?.dayOff) return false;
  return driver.dayOff.toUpperCase() === weekday;
}

/** Replacement column matches a driver record (e.g. AFTAB → driver AFTAB) */
export function replacementMatches(replacementColumnValue, replacementDriverName) {
  if (isNoReplacement(replacementColumnValue)) return false;
  return getNormalizedName(replacementColumnValue) === getNormalizedName(replacementDriverName);
}

/** Drivers off today whose sheet Replacement is this driver (AFTAB covers AFSAR on Monday, etc.) */
export function getPrimaryDriversCoveredBy(replacementDriver, allDrivers, weekday = getTodayWeekday()) {
  if (!replacementDriver) return [];
  return allDrivers.filter(
    d =>
      d.driver !== replacementDriver.driver &&
      isDriverOffToday(d, weekday) &&
      replacementMatches(d.replacement, replacementDriver.driver)
  );
}

/**
 * Trips shown for a driver today:
 * - On duty: own trips + trips of drivers they cover today (replacement)
 * - Off today: empty (trips appear on replacement driver's schedule)
 */
export function getScheduleForDriver(trips, driver, allDrivers) {
  const weekday = getTodayWeekday();
  const norm = getNormalizedName(driver.driver);

  if (isDriverOffToday(driver, weekday)) {
    const rep = (driver.replacement || '').trim();
    return {
      trips: [],
      offToday: true,
      replacementDriver: isNoReplacement(rep) ? null : rep,
      coveringFor: []
    };
  }

  const ownTrips = trips
    .filter(t => getNormalizedName(t.driver) === norm)
    .map(t => ({ ...t, _scheduleKind: 'own' }));

  const coveredPrimaries = getPrimaryDriversCoveredBy(driver, allDrivers, weekday);
  const coveredTrips = [];
  for (const primary of coveredPrimaries) {
    const pNorm = getNormalizedName(primary.driver);
    trips
      .filter(t => getNormalizedName(t.driver) === pNorm)
      .forEach(t => {
        coveredTrips.push({
          ...t,
          _scheduleKind: 'cover',
          _coveringFor: primary.driver
        });
      });
  }

  return {
    trips: [...ownTrips, ...coveredTrips],
    offToday: false,
    coveringFor: coveredPrimaries.map(d => d.driver),
    ownTripCount: ownTrips.length,
    coverTripCount: coveredTrips.length
  };
}

export function getDriverDutyStatus(driver) {
  if (!driver?.dayOff) return { status: 'ON_DUTY', textKey: 'onDutyToday', replacement: '' };
  const todayName = getTodayWeekday();
  if (driver.dayOff.toUpperCase() === todayName) {
    const rep = (driver.replacement || '').trim();
    if (!isNoReplacement(rep)) {
      return { status: 'OFF_DUTY', textKey: 'offDutyReplacement', replacement: rep };
    }
    return { status: 'OFF_DUTY', textKey: 'offDutyToday', replacement: '' };
  }
  return { status: 'ON_DUTY', textKey: 'onDutyToday', replacement: '' };
}

/** Digits only from contact column (phone, etc.) */
export function extractContactDigits(contact) {
  return (contact || '').toString().replace(/\D/g, '');
}

/** Login ID = driver name + contact number from sheet (normalized, lowercase) */
export function buildDriverLoginId(driverName, contactInfo = '') {
  const namePart = getNormalizedName(driverName).replace(/[^A-Z0-9]/gi, '').toLowerCase();
  const contactPart = extractContactDigits(contactInfo);
  return (namePart + contactPart) || namePart || 'driver';
}

/** Password = reverse(contact digits + login ID) */
export function buildDriverPassword(loginId, contactInfo = '') {
  const contactPart = extractContactDigits(contactInfo);
  const combined = contactPart + (loginId || '');
  if (!combined) return '1234';
  return combined.split('').reverse().join('');
}

/** Parse one CSV line respecting quoted commas */
export function parseCSVLine(line) {
  const cells = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === ',' && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells.map(c => c.replace(/^"|"$/g, '').trim());
}

function normalizeHeader(h) {
  return (h || '').toLowerCase().trim().replace(/\s+/g, ' ');
}

function rowToDriver(cells, colIndex) {
  const raw = {};
  Object.entries(colIndex).forEach(([key, idx]) => {
    raw[key] = cells[idx] ?? '';
  });

  const driverName = (raw.driver || '').trim();
  if (!driverName || driverName.toLowerCase().includes('trip schedule')) return null;

  return {
    driver: driverName,
    startPoint: raw.startPoint || '',
    endPoint: raw.endPoint || '',
    startTime: raw.startTime || '',
    endTime: raw.endTime || '',
    iqama: raw.iqama || '',
    vehicle: raw.vehicle || '',
    dayOff: raw.dayOff || '',
    replacement: raw.replacement || '',
    scheduledStops: raw.scheduledStops || '',
    scheduledTrips: raw.scheduledTrips || '',
    estimatedDistance: raw.estimatedDistance || '',
    estimatedDuration: raw.estimatedDuration || '',
    requiredDocuments: raw.requiredDocuments || '',
    nationality: raw.nationality || '',
    dateOfJoining: raw.dateOfJoining || '',
    estimatedFuel: raw.estimatedFuel || '',
    actualFuel: raw.actualFuel || '',
    contactInfo: raw.contactInfo || '',
    licenseNumber: raw.licenseNumber || '',
    licenseExpiry: raw.licenseExpiry || '',
    vacationPlan: raw.vacationPlan || '',
    vacationDays: raw.vacationDays || '',
    lastServiceDate: raw.lastServiceDate || '',
    nextServiceDue: raw.nextServiceDue || '',
    customId: raw.customId || '',
    customPw: raw.customPw || ''
  };
}

function isHtmlResponse(text) {
  const sample = (text || '').trim().slice(0, 200).toLowerCase();
  return !sample || sample.startsWith('<!doctype') || sample.startsWith('<html');
}

/** Drive Schedule Tab CSV */
export function isCsvDriverData(text) {
  if (isHtmlResponse(text)) return false;
  const sample = (text || '').trim().slice(0, 1200).toLowerCase();
  return sample.includes('driver') && (
    sample.includes('iqama') ||
    sample.includes('vehicle') ||
    sample.includes('start time') ||
    sample.includes('start point')
  );
}

/** Trip Schedule Tab CSV */
export function isCsvTripData(text) {
  if (isHtmlResponse(text)) return false;
  const sample = (text || '').trim().slice(0, 1200).toLowerCase();
  return sample.includes('time') && sample.includes('client') && sample.includes('driver');
}

export function isCsvScheduleData(text) {
  return isCsvDriverData(text) || isCsvTripData(text);
}

export async function fetchCsvText(urls, label = 'sheet', validateFn = isCsvScheduleData) {
  let lastError = null;
  for (const url of urls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
      clearTimeout(timeout);
      const text = await res.text();
      if (!res.ok) {
        lastError = new Error(`${label} HTTP ${res.status}`);
        continue;
      }
      if (!validateFn(text)) {
        lastError = new Error(`${label}: response is not CSV (publish sheet: Anyone with link can view)`);
        continue;
      }
      return text;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error(`${label} fetch failed`);
}

function isDriverScheduleHeaderLine(line) {
  const headers = parseCSVLine(line).map(normalizeHeader);
  if (!headers.length) return false;
  const first = headers[0];
  const isDriverCol = first === 'driver' || first.endsWith(' driver') || first.includes('driver');
  if (!isDriverCol) return false;
  return headers.includes('iqama') || headers.includes('vehicle') || headers.includes('start time') || headers.includes('start point');
}

export function parseDriversCSV(csvText) {
  const lines = csvText.split(/\r?\n/).filter(l => l.trim());
  const headerLineIndex = lines.findIndex(isDriverScheduleHeaderLine);
  if (headerLineIndex === -1) return [];

  const headers = parseCSVLine(lines[headerLineIndex]);
  const colIndex = {};
  headers.forEach((h, i) => {
    const key = HEADER_MAP[normalizeHeader(h)];
    if (key && key !== 'timeCol') colIndex[key] = i;
  });

  if (colIndex.driver === undefined) return [];

  const drivers = [];
  for (let i = headerLineIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('---') || line.toLowerCase().includes('trip schedule tab')) continue;

    const cells = parseCSVLine(line);
    const driver = rowToDriver(cells, colIndex);
    if (driver) drivers.push(driver);
  }
  return drivers;
}

export function parseTripsCSV(csvText) {
  const lines = csvText.split(/\r?\n/).filter(l => l.trim());
  const headerLineIndex = lines.findIndex(line => {
    const lower = line.toLowerCase();
    return lower.includes('time') && lower.includes('driver') && !lower.includes('start point');
  });
  if (headerLineIndex === -1) return [];

  const headers = parseCSVLine(lines[headerLineIndex]);
  const headerNorm = headers.map(normalizeHeader);
  const hasLocationCols = headerNorm.includes('location');
  const timeCol = headerNorm.findIndex(h => h.includes('time'));
  const driverCol = headerNorm.lastIndexOf('driver');
  const noteCol = headerNorm.findIndex(h => h === 'note');
  const stopLocationNameCol = headerNorm.findIndex(h => h === 'stop location name' || h.includes('stop location name'));
  // "Stop Location" may exist alongside "Stop Location Name". Prefer coordinates/address for routing.
  const stopCol = headerNorm.findIndex(h =>
    (h.includes('stop location') || h === 'stop location') &&
    !h.includes('stop location name')
  );

  const trips = [];
  for (let i = headerLineIndex + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('---')) continue;

    const cells = parseCSVLine(line);
    if (cells.length < 3) continue;

    const time = (timeCol >= 0 ? cells[timeCol] : cells[0])?.trim();
    const driver = (driverCol >= 0 ? cells[driverCol] : cells[cells.length - 2])?.trim();
    if (!time || !driver || !/\d/.test(time)) continue;

    const note = noteCol >= 0 ? (cells[noteCol] || '').trim() : '';
    const stopLocation = stopCol >= 0 ? (cells[stopCol] || '').trim() : '';
    const stopLocationName = stopLocationNameCol >= 0 ? (cells[stopLocationNameCol] || '').trim() : '';
    const taskEndCol = noteCol >= 0 ? noteCol : (driverCol >= 0 ? driverCol : cells.length - 2);
    const taskStartCol = timeCol >= 0 ? timeCol + 1 : 1;
    const step = hasLocationCols ? 3 : 2;

    const tasks = [];
    for (let j = taskStartCol; j < taskEndCol; j += step) {
      const client = (cells[j] || '').trim();
      if (!client) continue;

      if (hasLocationCols) {
        const location = (cells[j + 1] || '').trim();
        const shift = (cells[j + 2] || '').trim();
        if (client === 'FREE') {
          tasks.push({ client: 'FREE', location: '', shift: '' });
        } else if (client.toUpperCase() !== 'NOTE') {
          tasks.push({ client, location, shift });
        }
      } else {
        const shift = (cells[j + 1] || '').trim();
        if (client === 'FREE') {
          tasks.push({ client: 'FREE', location: '', shift: '' });
        } else {
          tasks.push({ client, location: '', shift });
        }
      }
    }

    trips.push({
      time,
      driver,
      tasks: tasks.filter(t => t.client),
      note,
      // Routing uses stopLocation (coordinates/address). Display uses stopLocationName.
      // If stopLocation column is missing, fall back to stopLocationName for routing too.
      stopLocation: stopLocation || stopLocationName,
      stopLocationName
    });
  }
  return trips;
}

export function escapeTripHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Parse Location cell from Trip Schedule Tab.
 * Recommended formats (use middle dot · or pipe |):
 *   Place only:     "Shangri-La, Jeddah"
 *   Place + leg:    "Shangri-La · 12.4 km · 18 min"
 *   Leg only (2nd+ stop): "12.4 km · 18 min"  — distance/time FROM previous client
 */
function hasLatLngInText(text) {
  return /^\s*-?\d+(?:\.\d+)?\s*[,;]\s*-?\d+(?:\.\d+)?\s*$/.test((text || '').trim());
}

export function parseLocationField(location) {
  const raw = (location || '').trim();
  if (!raw) {
    return { raw: '', place: '', distance: '', duration: '', legOnly: false };
  }

  const km = raw.match(/([\d.]+)\s*km/i);
  const min = raw.match(/([\d.]+)\s*min/i);
  const distance = km ? `${km[1]} km` : '';
  const duration = min ? `${min[1]} min` : '';

  let place = raw
    .replace(/^[→\-–>]+\s*/, '')
    .replace(/[\d.]+\s*km/gi, '')
    .replace(/[\d.]+\s*min/gi, '')
    .replace(/\s*[·|]\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const legOnly = !!(distance && duration && place.length < 4);

  if (legOnly) place = '';

  return { raw, place: place || (legOnly ? '' : raw), distance, duration, legOnly };
}

/** Distance/time label shown on arrow between consecutive clients */
export function getLegBetweenTasks(fromTask, toTask) {
  if (!toTask || toTask.client === 'FREE' || fromTask?.client === 'FREE') return '';
  const parsed = parseLocationField(toTask.location);
  if (parsed.distance || parsed.duration) {
    return [parsed.distance, parsed.duration].filter(Boolean).join(' · ');
  }
  return '';
}

/** One client stop in a trip row (Client → Location → Shift) */
export function buildTaskCardHtml(task, labels = {}) {
  const t = (key, fallback) => labels[key] ?? fallback;
  if (task.client === 'FREE') {
    return `
      <div class="task-card free-task">
        <div class="task-client">${escapeTripHtml(t('availableStandby', 'Available / On Standby'))}</div>
        <div class="task-shift"><i class="fa-solid fa-mug-hot"></i> ${escapeTripHtml(t('freeSlot', 'Free Slot'))}</div>
      </div>`;
  }

  const parsed = parseLocationField(task.location);
  const locationIsCoords = hasLatLngInText(task.location);
  const shift = (task.shift || '').trim();
  const shiftLower = shift.toLowerCase();
  const shiftIcon = shiftLower.includes('bring') ? 'fa-arrow-down-long' : 'fa-arrow-up-long';
  // Never render raw coordinates on the website (we use them only for live routing).
  const placeLine = !locationIsCoords && parsed.place && !parsed.legOnly ? parsed.place : '';
  const metrics = [parsed.distance, parsed.duration].filter(Boolean).join(' · ');
  const needsAddress = !placeLine && !locationIsCoords;

  return `
    <div class="task-card ${needsAddress ? 'task-needs-location' : ''}">
      <div class="task-client">${escapeTripHtml(task.client)}</div>
      ${placeLine ? `
        <div class="task-location" title="${escapeTripHtml(t('fldLocation', 'Location'))}">
          <i class="fa-solid fa-location-dot"></i>
          <span>${escapeTripHtml(placeLine)}</span>
        </div>` : needsAddress ? `
        <div class="task-location task-location-missing">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>${escapeTripHtml(t('routingNeedsLocation', 'Add address in Location'))}</span>
        </div>` : ''}
      ${metrics && !parsed.legOnly ? `
        <div class="task-leg-metrics">
          <i class="fa-solid fa-route"></i> ${escapeTripHtml(metrics)}
        </div>` : ''}
      ${shift ? `
        <div class="task-shift">
          <i class="fa-solid ${shiftIcon}"></i>
          ${escapeTripHtml(t('shiftLabel', 'Shift'))}: ${escapeTripHtml(shift)}
        </div>` : ''}
    </div>`;
}

/** Row-wise route: client → client → client with optional trip meta */
export function buildTripTimelineHtml(trip, labels = {}) {
  const t = (key, fallback) => labels[key] ?? fallback;
  const activeTasks = (trip.tasks || []).filter(x => x.client);
  const routeTasks = activeTasks.filter(x => {
    const c = (x.client || '').toUpperCase();
    return c && c !== 'FREE' && c !== 'RTY';
  });
  const isFree = activeTasks.length === 1 && activeTasks[0].client?.toUpperCase() === 'FREE';

  const routeHtml = routeTasks.length
    ? `<div class="trip-route-row ${isFree ? 'trip-route-free' : ''}">
        ${routeTasks.map((task, idx) => {
          const card = buildTaskCardHtml(task, labels);
          if (idx >= routeTasks.length - 1) return card;
          const leg = getLegBetweenTasks(task, routeTasks[idx + 1]);
          const legHtml = leg
            ? `<span class="leg-stats"><i class="fa-solid fa-road"></i> ${escapeTripHtml(leg)}</span>`
            : '';
          return `${card}<span class="route-arrow" data-leg-index="${idx}" aria-hidden="true">${legHtml}<i class="fa-solid fa-arrow-right"></i></span>`;
        }).join('')}
      </div>`
    : '';

  const stopNameTextRaw = (trip.stopLocationName || '').trim();
  const stopTextForRouting = (trip.stopLocation || '').trim();
  // If stop location name is actually coordinates, hide it.
  const stopDisplayText = stopNameTextRaw && !hasLatLngInText(stopNameTextRaw) ? stopNameTextRaw : '';
  const noteText = (trip.note || '').trim();
  const na = t('na', 'N/A');

  const tripIndex = trip._tripIndex ?? '';
  const coverTag = trip._coveringFor
    ? `<span class="trip-meta-chip cover"><i class="fa-solid fa-user-gear"></i> ${escapeTripHtml(t('coveringFor', 'Covering'))}: ${escapeTripHtml(trip._coveringFor)}</span>`
    : '';

  return `
    <div class="timeline-node ${isFree ? 'free-slot' : ''} ${trip._scheduleKind === 'cover' ? 'timeline-cover-trip' : ''}" data-trip-index="${tripIndex}">
      <div class="timeline-dot"></div>
      <div class="timeline-time-row">
        <span class="timeline-time-badge">${escapeTripHtml(trip.time)}</span>
        ${coverTag}
        ${noteText ? `<span class="trip-meta-chip note"><i class="fa-solid fa-note-sticky"></i> ${escapeTripHtml(noteText)}</span>` : ''}
      </div>
      ${routeHtml}
      <div class="trip-stop-location-row">
        <div class="trip-stop-location-card">
          <div class="trip-stop-label"><i class="fa-solid fa-map-pin"></i> ${escapeTripHtml(
            stopDisplayText ? t('stopLocationName', 'Stop Location Name') : t('stopLocation', 'Stop Location')
          )}</div>
          <div class="trip-stop-value">${stopDisplayText
            ? escapeTripHtml(stopDisplayText)
            : `<span class="text-muted">${escapeTripHtml(na)}</span>`}</div>
          ${routeTasks.length > 0 && stopTextForRouting ? `<div class="trip-stop-leg" data-stop-leg></div>` : ''}
        </div>
      </div>
    </div>`;
}

export function hashScheduleData(drivers, trips) {
  const str = JSON.stringify({ drivers, trips });
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

export async function fetchSheetData() {
  const [driverCsv, tripCsv] = await Promise.all([
    fetchCsvText(getDriverSheetUrls(), 'Drive Schedule', isCsvDriverData),
    fetchCsvText(getTripSheetUrls(), 'Trip Schedule', isCsvTripData)
  ]);

  const drivers = parseDriversCSV(driverCsv);
  const trips = parseTripsCSV(tripCsv);

  if (drivers.length === 0) {
    throw new Error('No drivers parsed — check Drive Schedule Tab headers');
  }

  return { drivers, trips };
}

export function saveScheduleCache(drivers, trips) {
  localStorage.setItem('carepro_schedule_data', JSON.stringify({ drivers, trips, syncedAt: Date.now() }));
}

export function loadScheduleCache() {
  const raw = localStorage.getItem('carepro_schedule_data');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

