import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY } from './firebase-config.js';

// App configuration — update GOOGLE_CLIENT_ID for real Gmail sign-in
export const APP_CONFIG = {
  FIREBASE: { ...FIREBASE_CONFIG, vapidKey: FIREBASE_VAPID_KEY },
  // Create at https://console.cloud.google.com → APIs → OAuth 2.0 Client ID (Web)
  // Authorized JavaScript origins: your site URL (e.g. http://localhost, https://yoursite.github.io)
  GOOGLE_CLIENT_ID: '',

  ADMIN_LOGIN_ID: 'care-pro-admin',
  ADMIN_PASSWORD: 'vddf2jjwm3x7p27frhrt8bvht',

  SHEET_ID: '1Q-l_V0fgflNCnpR0U1w0Eqb3h0cpBYp5F326ZUZFehE',
  DRIVER_TAB_GID: '0',
  TRIP_TAB_GID: '495910966',

  SYNC_INTERVAL_MS: 60000,

  /** Live distance/time: Nominatim (geocode) + OSRM (driving route). Free; respect rate limits. */
  ROUTING: {
    enabled: true,
    cacheMinutes: 10,
    geocodeDelayMs: 1100,
    /** false = only use real addresses/coords in Location (avoids wrong km from client names) */
    allowClientNameGeocode: false,
    geocodeSuffix: 'Jeddah, Saudi Arabia',
    /** Saudi Arabia bbox for Photon (minLon, minLat, maxLon, maxLat) */
    geocodeBbox: '34.5,16.0,55.7,32.2',
    userAgent: 'CarePro-Transportation/1.0 (contact: your-email@example.com)'
  }
};

function gvizCsvUrl(gid) {
  const { SHEET_ID } = APP_CONFIG;
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${gid}`;
}

function exportCsvUrl(gid) {
  const { SHEET_ID } = APP_CONFIG;
  const base = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;
  return gid && gid !== '0' ? `${base}&gid=${gid}` : base;
}

/** URLs tried in order until CSV loads (CORS-safe proxy first in dev) */
export function getDriverSheetUrls() {
  const { DRIVER_TAB_GID } = APP_CONFIG;
  const urls = [];
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    urls.push('/api/sheets/driver');
  }
  urls.push(gvizCsvUrl(DRIVER_TAB_GID), exportCsvUrl(DRIVER_TAB_GID));
  return urls;
}

export function getTripSheetUrls() {
  const { TRIP_TAB_GID } = APP_CONFIG;
  const urls = [];
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
    urls.push('/api/sheets/trips');
  }
  urls.push(gvizCsvUrl(TRIP_TAB_GID), exportCsvUrl(TRIP_TAB_GID));
  return urls;
}

export function getDriverSheetUrl() {
  return getDriverSheetUrls()[getDriverSheetUrls().length - 1];
}

export function getTripSheetUrl() {
  return getTripSheetUrls()[getTripSheetUrls().length - 1];
}
