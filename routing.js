/**
 * Live driving distance & time via Photon (geocode) + OSRM (driving route).
 * Only uses real addresses/coordinates from the sheet — never guesses from client names unless configured.
 */
import { APP_CONFIG } from './config.js';
import { parseLocationField, getLegBetweenTasks } from './sheets.js';

const GEO_CACHE_KEY = 'carepro_geocode_cache';
const ROUTE_CACHE_KEY = 'carepro_route_cache';

let geocodeQueue = Promise.resolve();
let lastGeocodeMs = 0;

function routingCfg() {
  return APP_CONFIG.ROUTING || {};
}

function isEnabled() {
  return routingCfg().enabled !== false;
}

function cacheTtlMs() {
  return (routingCfg().cacheMinutes ?? 10) * 60 * 1000;
}

function loadJson(key, fallback = {}) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* quota */
  }
}

/** "21.48, 39.19" or "39.19, 21.48" */
export function parseLatLng(text) {
  const raw = (text || '').trim();
  // Accept coordinates even if the cell contains extra text, e.g.
  // "21.56, 39.12RTY" or "Stop: 21.56,39.12".
  const m = raw.match(/(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const a = parseFloat(m[1]);
  const b = parseFloat(m[2]);
  if (Math.abs(a) <= 90 && Math.abs(b) <= 180) return { lat: a, lon: b };
  if (Math.abs(b) <= 90 && Math.abs(a) <= 180) return { lat: b, lon: a };
  return null;
}

function osrmBase() {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    return '/api/osrm';
  }
  return 'https://router.project-osrm.org';
}

function scheduleGeocode(fn) {
  geocodeQueue = geocodeQueue.then(async () => {
    const minGap = routingCfg().geocodeDelayMs ?? 1100;
    const wait = minGap - (Date.now() - lastGeocodeMs);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastGeocodeMs = Date.now();
    return fn();
  });
  return geocodeQueue;
}

/** True if Location has a real address or coordinates (safe for routing) */
export function hasRoutableLocation(task) {
  if (!task?.client || task.client === 'FREE') return false;
  const raw = (task.location || '').trim();
  if (parseLatLng(raw)) return true;
  const parsed = parseLocationField(raw);
  if (parseLatLng(parsed.place)) return true;
  if (parsed.place && !parsed.legOnly && parsed.place.length >= 4) return true;
  return false;
}

/** Text to geocode — only real Location/address, not client name (unless allowed in config) */
export function getStopGeocodeQuery(task) {
  if (!task?.client || task.client === 'FREE') return null;

  const raw = (task.location || '').trim();
  const direct = parseLatLng(raw);
  if (direct) return null;

  const parsed = parseLocationField(raw);
  if (parseLatLng(parsed.place)) return null;

  if (parsed.place && !parsed.legOnly && parsed.place.length >= 4) {
    return parsed.place;
  }

  if (routingCfg().allowClientNameGeocode === true) {
    const suffix = routingCfg().geocodeSuffix || 'Jeddah, Saudi Arabia';
    return `${task.client}, ${suffix}`;
  }

  return null;
}

export function getStopLocationQuery(stopLocationText) {
  const raw = (stopLocationText || '').trim();
  if (!raw) return null;
  if (parseLatLng(raw)) return null;
  return raw;
}

async function geocodePhoton(q) {
  const bbox = routingCfg().geocodeBbox;
  const bboxParam = bbox ? `&bbox=${bbox}` : '';
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=en${bboxParam}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Photon HTTP ${res.status}`);
  const data = await res.json();
  const feat = data.features?.[0];
  if (!feat) throw new Error(`Photon: not found`);
  const [lon, lat] = feat.geometry.coordinates;
  const p = feat.properties || {};
  const displayName = [p.name, p.street, p.city, p.country].filter(Boolean).join(', ');
  return { lat, lon, displayName, source: 'photon' };
}

async function geocode(query) {
  const q = (query || '').trim();
  if (!q) return null;

  const cache = loadJson(GEO_CACHE_KEY);
  if (cache[q]) return cache[q];

  return scheduleGeocode(async () => {
    const result = await geocodePhoton(q);
    cache[q] = result;
    saveJson(GEO_CACHE_KEY, cache);
    return result;
  });
}

export async function resolveTextCoords(text) {
  const raw = (text || '').trim();
  if (!raw) return null;
  const direct = parseLatLng(raw);
  if (direct) return { ...direct, displayName: '', source: 'coords' };
  return geocode(raw);
}

export async function resolveStopCoords(task) {
  const raw = (task?.location || '').trim();
  const direct = parseLatLng(raw) || parseLatLng(parseLocationField(raw).place);
  if (direct) return { ...direct, displayName: '', source: 'coords' };

  const query = getStopGeocodeQuery(task);
  if (!query) return null;
  return geocode(query);
}

async function fetchOsrmRoute(from, to) {
  const cacheKey = `${from.lon.toFixed(5)},${from.lat.toFixed(5)};${to.lon.toFixed(5)},${to.lat.toFixed(5)}`;
  const cache = loadJson(ROUTE_CACHE_KEY);
  const hit = cache[cacheKey];
  if (hit && Date.now() - hit.at < cacheTtlMs()) {
    return { ...hit, fromCache: true };
  }

  const path = `${from.lon},${from.lat};${to.lon},${to.lat}`;
  const url = `${osrmBase()}/route/v1/driving/${path}?overview=false`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes?.[0]) {
    throw new Error(data.message || 'No route found');
  }

  const r = data.routes[0];
  const durationMin = Math.max(1, Math.round(r.duration / 60));
  const distanceKm = (r.distance / 1000).toFixed(1);
  const result = {
    distanceKm,
    durationMin,
    label: `${distanceKm} km · ${durationMin} min`,
    live: true,
    at: Date.now(),
    fromName: from.displayName || '',
    toName: to.displayName || ''
  };

  cache[cacheKey] = result;
  saveJson(ROUTE_CACHE_KEY, cache);
  return result;
}

/** Driving leg between two stops; optional trip stopLocation as text-only fallback display only */
export async function computeLegBetweenTasks(fromTask, toTask, tripContext = {}) {
  if (!isEnabled()) {
    const manual = getLegBetweenTasks(fromTask, toTask);
    return manual ? { label: manual, live: false } : null;
  }

  if (!fromTask || !toTask || fromTask.client === 'FREE' || toTask.client === 'FREE') {
    return null;
  }

  const fromOk = hasRoutableLocation(fromTask);
  const toOk = hasRoutableLocation(toTask);

  if (!fromOk || !toOk) {
    const manual = getLegBetweenTasks(fromTask, toTask);
    if (manual) return { label: manual, live: false };
    return {
      label: '',
      live: false,
      needsLocation: true,
      missingHint: !fromOk && !toOk ? 'both' : !fromOk ? 'from' : 'to'
    };
  }

  try {
    const from = await resolveStopCoords(fromTask);
    const to = await resolveStopCoords(toTask);
    if (!from || !to) {
      return { label: '', live: false, needsLocation: true };
    }
    return await fetchOsrmRoute(from, to);
  } catch (err) {
    console.warn('Live route failed', fromTask?.client, '→', toTask?.client, err);
    const manual = getLegBetweenTasks(fromTask, toTask);
    return manual ? { label: manual, live: false } : { label: '', live: false, needsLocation: true, error: true };
  }
}

/** Leg from last client to row Stop Location (sheet column) */
export async function computeLegToStopLocation(lastTask, stopLocationText) {
  if (!isEnabled() || !lastTask || lastTask.client === 'FREE') return null;
  const stopRaw = (stopLocationText || '').trim();
  if (!stopRaw) return null;
  if (!hasRoutableLocation(lastTask)) {
    return { needsLocation: true, isStopLeg: true };
  }

  try {
    const from = await resolveStopCoords(lastTask);
    const to = await resolveTextCoords(stopRaw);
    if (!from || !to) return { needsLocation: true, isStopLeg: true };
    const route = await fetchOsrmRoute(from, to);
    return { ...route, isStopLeg: true };
  } catch {
    return { needsLocation: true, isStopLeg: true, error: true };
  }
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function formatLegHtml(leg, labels = {}) {
  const calculatingText = labels.calculating || 'Calculating…';
  const needsLoc = labels.needsLocation || 'Add addresses in Location column';
  const routeFailed = labels.routeFailed || 'Route not found';

  if (!leg) {
    return `<span class="leg-stats leg-pending"><i class="fa-solid fa-spinner fa-spin"></i> ${esc(calculatingText)}</span>`;
  }
  if (leg.needsLocation) {
    return `<span class="leg-stats leg-missing" title="${esc(needsLoc)}"><i class="fa-solid fa-circle-exclamation"></i> ${esc(needsLoc)}</span>`;
  }
  if (leg.error && !leg.label) {
    return `<span class="leg-stats leg-missing"><i class="fa-solid fa-circle-exclamation"></i> ${esc(routeFailed)}</span>`;
  }
  if (!leg.label) return '';

  const liveTag = leg.live ? `<span class="leg-live-badge">${esc(labels.liveTag || 'live')}</span>` : '';
  const title = leg.fromName && leg.toName ? `title="${esc(leg.fromName)} → ${esc(leg.toName)}"` : '';
  return `<span class="leg-stats ${leg.live ? 'leg-live' : ''}" ${title}><i class="fa-solid fa-road"></i> ${esc(leg.label)}${liveTag}</span>`;
}

/** Fill route arrows + optional leg to Stop Location */
export async function applyLiveLegsToTimeline(container, trips, labels = {}) {
  if (!container) return;

  const nodes = container.querySelectorAll('.timeline-node[data-trip-index]');
  for (const node of nodes) {
    const tIdx = parseInt(node.dataset.tripIndex, 10);
    const trip = trips[tIdx];
    if (!trip) continue;

    // Route legs must be chained only through real clients (skip FREE slots and RTY marker).
    const tasks = (trip.tasks || []).filter(x => {
      const c = (x.client || '').toUpperCase();
      return c && c !== 'FREE' && c !== 'RTY';
    });
    const arrows = node.querySelectorAll('.route-arrow[data-leg-index]');

    for (const arrow of arrows) {
      const legIdx = parseInt(arrow.dataset.legIndex, 10);
      const fromTask = tasks[legIdx];
      const toTask = tasks[legIdx + 1];
      if (!fromTask || !toTask) continue;

      arrow.innerHTML = `${formatLegHtml(null, labels)}<i class="fa-solid fa-arrow-right"></i>`;

      if (isEnabled()) {
        const leg = await computeLegBetweenTasks(fromTask, toTask, trip);
        arrow.innerHTML = `${formatLegHtml(leg, labels)}<i class="fa-solid fa-arrow-right"></i>`;
      } else {
        const manual = getLegBetweenTasks(fromTask, toTask);
        arrow.innerHTML = `${formatLegHtml(manual ? { label: manual, live: false } : null, labels)}<i class="fa-solid fa-arrow-right"></i>`;
      }
    }

    const stopEl = node.querySelector('[data-stop-leg]');
    if (stopEl && trip.stopLocation?.trim() && tasks.length > 0) {
      const lastRelevant = tasks[tasks.length - 1];
      if (lastRelevant && isEnabled()) {
        stopEl.innerHTML = `<span class="leg-pending"><i class="fa-solid fa-spinner fa-spin"></i></span>`;
        const stopLeg = await computeLegToStopLocation(lastRelevant, trip.stopLocation);
        if (stopLeg?.label) {
          stopEl.innerHTML = formatLegHtml(stopLeg, labels);
        } else if (stopLeg?.needsLocation) {
          stopEl.innerHTML = `<span class="stop-leg-muted">${esc(labels.stopNeedsAddress || 'Add Location + Stop Location for route')}</span>`;
        }
      }
    }
  }
}

export function clearRouteCaches() {
  localStorage.removeItem(ROUTE_CACHE_KEY);
  localStorage.removeItem(GEO_CACHE_KEY);
}
