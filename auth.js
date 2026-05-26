import { APP_CONFIG } from './config.js';
import { buildDriverLoginId, buildDriverPassword, getNormalizedName } from './sheets.js';

const SESSION_KEY = 'carepro_session';
const ACCOUNTS_KEY = 'carepro_accounts';

export function getSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (session.expiresAt && Date.now() > session.expiresAt) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function setSession(session) {
  const data = {
    ...session,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function requireAuth(roles = ['driver', 'admin']) {
  const session = getSession();
  if (!session || !roles.includes(session.role)) {
    window.location.href = 'login.html';
    return null;
  }
  return session;
}

export function loginWithCredentials(loginId, password) {
  const id = loginId.trim().toLowerCase();

  if (id === APP_CONFIG.ADMIN_LOGIN_ID.toLowerCase() && password === APP_CONFIG.ADMIN_PASSWORD) {
    const session = { role: 'admin', name: 'Administrator', loginId: 'admin', userId: 'admin' };
    setSession(session);
    return { ok: true, session };
  }

  const accounts = getAccounts();
  const account = accounts.find(a => a.loginId === id && a.password === password);
  if (account) {
    const session = {
      role: 'driver',
      name: account.driverName,
      loginId: account.loginId,
      userId: account.loginId,
      driverName: account.driverName,
      vehicle: account.vehicle,
      email: account.email || ''
    };
    setSession(session);
    return { ok: true, session };
  }

  return { ok: false, error: 'invalidCredentials' };
}

export function loginWithGmailProfile(driverName, email = '', contactInfo = '') {
  const loginId = buildDriverLoginId(driverName, contactInfo);
  const session = {
    role: 'driver',
    name: driverName,
    loginId,
    userId: loginId,
    driverName,
    email,
    viaGmail: true
  };
  setSession(session);
  return { ok: true, session };
}

export function loginWithGmailEmail(email) {
  const accounts = getAccounts();
  const match = accounts.find(a => a.email && a.email.toLowerCase() === email.toLowerCase());
  if (match) {
    return loginWithGmailProfile(match.driverName, email);
  }
  return { ok: false, error: 'gmailNotFound' };
}

export function syncAccountsFromDrivers(drivers) {
  const existing = getAccounts();
  const accounts = drivers.map(d => {
    const loginId = buildDriverLoginId(d.driver, d.contactInfo);
    const password = buildDriverPassword(loginId, d.contactInfo);
    const prev = existing.find(
      a => getNormalizedName(a.driverName) === getNormalizedName(d.driver)
    );
    return {
      loginId,
      password,
      driverName: d.driver,
      vehicle: d.vehicle || '',
      iqama: d.iqama || '',
      contactInfo: d.contactInfo || '',
      email: prev?.email || ''
    };
  });
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  return accounts;
}

export function getAccounts() {
  const raw = localStorage.getItem(ACCOUNTS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function findDriverByName(drivers, name) {
  const norm = getNormalizedName(name);
  return drivers.find(d => getNormalizedName(d.driver) === norm);
}

export function redirectByRole(session) {
  if (session.role === 'admin') {
    window.location.href = 'admin.html';
  } else {
    window.location.href = 'driver.html';
  }
}

export function logout() {
  clearSession();
  window.location.href = 'login.html';
}
