let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent Chrome 67 and earlier from automatically showing the prompt
  e.preventDefault();
  // Stash the event so it can be triggered later.
  deferredPrompt = e;
  // Update UI to notify the user they can add to home screen
  showInstallBanner();
});

function showInstallBanner() {
  if (localStorage.getItem('carepro_pwa_dismissed')) return;

  const existing = document.getElementById('pwa-install-banner');
  if (existing) return;

  const banner = document.createElement('div');
  banner.id = 'pwa-install-banner';
  banner.className = 'pwa-install-banner glass-panel';
  
  banner.innerHTML = `
    <div class="pwa-install-content">
      <img src="logo.png" alt="Care-Pro Logo" class="pwa-logo">
      <div class="pwa-text">
        <h4>Install Care-Pro</h4>
        <p>Add to your home screen for quick access and offline use.</p>
      </div>
    </div>
    <div class="pwa-actions">
      <button id="pwa-install-btn" class="btn btn-primary btn-sm">Install</button>
      <button id="pwa-dismiss-btn" class="btn btn-secondary btn-sm"><i class="fa-solid fa-xmark"></i></button>
    </div>
  `;
  
  document.body.appendChild(banner);

  const autoHideTimer = setTimeout(() => {
    if (document.body.contains(banner)) {
      banner.style.animation = 'slideDown 0.5s forwards';
      setTimeout(() => banner.remove(), 500);
    }
  }, 3000);

  document.getElementById('pwa-install-btn').addEventListener('click', async () => {
    clearTimeout(autoHideTimer);
    // Hide the app provided install promotion
    banner.remove();
    // Show the install prompt
    if (deferredPrompt) {
      deferredPrompt.prompt();
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
      } else {
        console.log('User dismissed the install prompt');
      }
      deferredPrompt = null;
    }
  });

  document.getElementById('pwa-dismiss-btn').addEventListener('click', () => {
    clearTimeout(autoHideTimer);
    banner.remove();
    localStorage.setItem('carepro_pwa_dismissed', 'true');
  });
}

// For iOS (Safari doesn't support beforeinstallprompt)
function isIos() {
  const userAgent = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(userAgent);
}
function isInStandaloneMode() {
  return ('standalone' in window.navigator) && (window.navigator.standalone);
}

if (isIos() && !isInStandaloneMode() && !localStorage.getItem('carepro_pwa_dismissed')) {
  setTimeout(() => {
    const existing = document.getElementById('pwa-install-banner');
    if (existing) return;

    const banner = document.createElement('div');
    banner.id = 'pwa-install-banner';
    banner.className = 'pwa-install-banner glass-panel';
    
    banner.innerHTML = `
      <div class="pwa-install-content">
        <img src="logo.png" alt="Care-Pro Logo" class="pwa-logo">
        <div class="pwa-text">
          <h4>Install Care-Pro</h4>
          <p>Tap <i class="fa-solid fa-arrow-up-from-bracket"></i> then "Add to Home Screen".</p>
        </div>
      </div>
      <div class="pwa-actions">
        <button id="pwa-dismiss-btn" class="btn btn-secondary btn-sm">Got it</button>
      </div>
    `;
    
    document.body.appendChild(banner);

    const autoHideTimerIos = setTimeout(() => {
      if (document.body.contains(banner)) {
        banner.style.animation = 'slideDown 0.5s forwards';
        setTimeout(() => banner.remove(), 500);
      }
    }, 3000);
    
    document.getElementById('pwa-dismiss-btn').addEventListener('click', () => {
      clearTimeout(autoHideTimerIos);
      banner.remove();
      localStorage.setItem('carepro_pwa_dismissed', 'true');
    });
  }, 1000);
}
