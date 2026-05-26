import { APP_CONFIG } from './config.js';
import { initI18n, setupLangToggle, t, applyTranslations } from './i18n.js';
import { getSession, loginWithCredentials, loginWithGmailEmail, loginWithGmailProfile, redirectByRole, syncAccountsFromDrivers } from './auth.js';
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

function showGmailPicker(drivers) {
  const modal = document.getElementById('gmail-picker-modal');
  const list = document.getElementById('gmail-driver-list');
  list.innerHTML = '';
  drivers.forEach(d => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gmail-driver-item';
    btn.innerHTML = `
      <span class="gdi-name">${d.driver}</span>
      <span class="gdi-meta"><i class="fa-solid fa-car"></i> ${d.vehicle || '—'}</span>
    `;
    btn.addEventListener('click', () => {
      const result = loginWithGmailProfile(d.driver, '', d.contactInfo || '');
      if (result.ok) redirectByRole(result.session);
    });
    list.appendChild(btn);
  });
  modal.style.display = 'flex';
}

function initGoogleSignIn(drivers) {
  const container = document.getElementById('google-signin-btn');
  const fallbackBtn = document.getElementById('gmail-fallback-btn');

  fallbackBtn?.addEventListener('click', () => showGmailPicker(drivers));

  if (!APP_CONFIG.GOOGLE_CLIENT_ID) {
    if (container) container.style.display = 'none';
    return;
  }

  const tryRender = () => {
    if (!window.google?.accounts?.id) return false;
    window.google.accounts.id.initialize({
      client_id: APP_CONFIG.GOOGLE_CLIENT_ID,
      callback: (response) => {
        try {
          const payload = JSON.parse(atob(response.credential.split('.')[1]));
          const email = payload.email;
          const result = loginWithGmailEmail(email);
          if (result.ok) {
            redirectByRole(result.session);
          } else {
            showGmailPicker(drivers);
            showToast(t('gmailNotFound'), 'warning');
          }
        } catch (e) {
          console.error(e);
          showToast(t('gmailNotFound'), 'error');
        }
      }
    });
    window.google.accounts.id.renderButton(container, {
      theme: 'outline',
      size: 'large',
      width: 320,
      text: 'signin_with',
      locale: document.documentElement.lang === 'ar' ? 'ar' : 'en'
    });
    if (fallbackBtn) fallbackBtn.style.display = 'none';
    return true;
  };

  if (!tryRender()) {
    const interval = setInterval(() => {
      if (tryRender()) clearInterval(interval);
    }, 300);
    setTimeout(() => clearInterval(interval), 8000);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initI18n();
  setupLangToggle();
  initTheme();

  const existing = getSession();
  if (existing) {
    redirectByRole(existing);
    return;
  }

  const drivers = await loadDriversForAccounts();
  initGoogleSignIn(drivers);

  document.getElementById('close-gmail-picker')?.addEventListener('click', () => {
    document.getElementById('gmail-picker-modal').style.display = 'none';
  });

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
});
