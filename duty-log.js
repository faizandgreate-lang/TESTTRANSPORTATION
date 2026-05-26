/**
 * Duty Log Module
 * Manages daily driver duty log entries in localStorage.
 * Each entry tracks start/end duty with bus details.
 */

import { isFirebaseEnabled, fbSaveDutyLog, fbGetDutyLogs, fbUpdateDutyLog } from './firebase.js';

const DUTY_LOGS_KEY = 'carepro_duty_logs';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/**
 * Get all duty logs
 */
export async function getAllDutyLogs() {
  if (isFirebaseEnabled()) {
    try {
      const fbLogs = await fbGetDutyLogs();
      if (fbLogs && fbLogs.length > 0) return fbLogs;
    } catch (e) {
      console.warn('Firebase duty logs fetch failed, falling back to local', e);
    }
  }
  const raw = localStorage.getItem(DUTY_LOGS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveLogs(logs) {
  localStorage.setItem(DUTY_LOGS_KEY, JSON.stringify(logs));
}

/**
 * Create a START DUTY entry.
 */
export async function startDutyLog({ driverLoginId, driverName, busNumber, busTakenFrom, startDutyTime }) {
  const entry = {
    id: uid(),
    date: new Date().toISOString().split('T')[0], // YYYY-MM-DD
    month: new Date().getMonth(), // 0-11
    year: new Date().getFullYear(),
    driverLoginId,
    driverName,
    busNumber: busNumber || '',
    busTakenFrom: busTakenFrom || '',
    startDutyTime: startDutyTime || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    finishDutyTime: '',
    busDeliveredTo: '',
    notes: '',
    status: 'active', // 'active' or 'completed'
    createdAt: Date.now()
  };

  if (isFirebaseEnabled()) {
    try {
      return await fbSaveDutyLog(entry);
    } catch (e) {
      console.warn('Firebase save duty log failed, falling back to local', e);
    }
  }

  const logs = await getAllDutyLogs();
  logs.unshift(entry);
  saveLogs(logs);
  return entry;
}

/**
 * Complete/end a duty log entry.
 */
export async function endDutyLog(logId, { finishDutyTime, busNumber, busDeliveredTo, notes }) {
  const updates = {
    finishDutyTime: finishDutyTime || new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    busDeliveredTo: busDeliveredTo || '',
    notes: notes || '',
    status: 'completed',
    completedAt: Date.now()
  };
  if (busNumber) updates.busNumber = busNumber;

  if (isFirebaseEnabled()) {
    try {
      await fbUpdateDutyLog(logId, updates);
      return { id: logId, ...updates };
    } catch (e) {
      console.warn('Firebase update duty log failed, falling back to local', e);
    }
  }

  const logs = await getAllDutyLogs();
  const idx = logs.findIndex(l => l.id === logId);
  if (idx === -1) return null;
  logs[idx] = { ...logs[idx], ...updates };
  saveLogs(logs);
  return logs[idx];
}

/**
 * Get duty logs for a specific driver for a given month/year.
 */
export async function getDriverDutyLogs(driverLoginId, month, year, driverName) {
  const logs = await getAllDutyLogs();
  const idMatch = String(driverLoginId).toLowerCase();
  const nameMatch = driverName ? String(driverName).toLowerCase().trim() : null;

  return logs.filter(l => {
    const logId = String(l.driverLoginId).toLowerCase();
    const logName = String(l.driverName || '').toLowerCase().trim();
    
    const isIdMatch = logId === idMatch;
    const isNameMatch = nameMatch && logName === nameMatch;

    return (isIdMatch || isNameMatch) && Number(l.month) === Number(month) && Number(l.year) === Number(year);
  }).sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Get the active (not completed) duty entry for a driver today.
 */
export async function getActiveDutyLog(driverLoginId) {
  const logs = await getAllDutyLogs();
  const today = new Date().toISOString().split('T')[0];
  return logs.find(l =>
    l.driverLoginId === driverLoginId &&
    l.date === today &&
    l.status === 'active'
  ) || null;
}

/**
 * Get all unique driver IDs that have duty logs.
 */
export async function getDriversWithLogs() {
  const logs = await getAllDutyLogs();
  const map = new Map();
  logs.forEach(l => {
    if (!map.has(l.driverLoginId)) {
      map.set(l.driverLoginId, l.driverName);
    }
  });
  return Array.from(map.entries()).map(([id, name]) => ({ driverLoginId: id, driverName: name }));
}

/**
 * Get available months for a driver (returns array of { month, year, label }).
 */
export function getAvailableMonths(driverLoginId) {
  const logs = getAllDutyLogs().filter(l => l.driverLoginId === driverLoginId);
  const monthSet = new Set();
  const result = [];
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];

  logs.forEach(l => {
    const key = `${l.year}-${l.month}`;
    if (!monthSet.has(key)) {
      monthSet.add(key);
      result.push({ month: l.month, year: l.year, label: `${monthNames[l.month]} ${l.year}` });
    }
  });

  // Sort newest first
  result.sort((a, b) => b.year - a.year || b.month - a.month);

  // Always include current month if not present
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${now.getMonth()}`;
  if (!monthSet.has(currentKey)) {
    result.unshift({ month: now.getMonth(), year: now.getFullYear(), label: `${monthNames[now.getMonth()]} ${now.getFullYear()}` });
  }

  return result;
}

/**
 * Get all duty logs grouped by driver (for admin view).
 * Returns { driverLoginId, driverName, logs: [...] }[]
 */
export function getAllDriversDutyLogsGrouped(month, year) {
  const logs = getAllDutyLogs().filter(l => l.month === month && l.year === year);
  const map = new Map();
  logs.forEach(l => {
    if (!map.has(l.driverLoginId)) {
      map.set(l.driverLoginId, { driverLoginId: l.driverLoginId, driverName: l.driverName, logs: [] });
    }
    map.get(l.driverLoginId).logs.push(l);
  });
  return Array.from(map.values());
}
