import { initI18n, setupLangToggle, t, applyTranslations } from './i18n.js';
import { getSession, loginWithCredentials, redirectByRole, syncAccountsFromDrivers } from './auth.js';
import { fetchSheetData, loadScheduleCache, saveScheduleCache } from './sheets.js';
import { transportationData } from './data.js';

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fa-solid fa-circle-info"></i><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function initTheme() {
  const theme = localStorage.getItem('carepro_theme') || 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.querySelector('i').className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    btn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('carepro_theme', next);
      btn.querySelector('i').className = next === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
  }
}

async function loadDriversForAccounts() {
  try {
    const { drivers, trips } = await fetchSheetData();
    saveScheduleCache(drivers, trips);
    syncAccountsFromDrivers(drivers);
    return drivers;
  } catch {
    const cached = loadScheduleCache();
    const drivers = cached?.drivers || transportationData.drivers;
    syncAccountsFromDrivers(drivers);
    return drivers;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initI18n();
  setupLangToggle();
  initTheme();

  const existing = getSession();
  if (existing) {
    redirectByRole(existing);
    return;
  }

  // Register form submit immediately so UI stays responsive
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const loginId = document.getElementById('login-id').value;
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');

    const result = loginWithCredentials(loginId, password);
    if (result.ok) {
      errEl.style.display = 'none';
      redirectByRole(result.session);
    } else {
      errEl.textContent = t(result.error || 'invalidCredentials');
      errEl.style.display = 'block';
    }
  });

  document.addEventListener('languageChanged', () => applyTranslations());

  // Load drivers in background (non-blocking)
  loadDriversForAccounts().catch(() => {});
});
