// Global Footer with Easter Egg

let clickCount = 0;
let clickTimeout = null;

function handleFooterClick() {
  clickCount++;
  if (clickTimeout) clearTimeout(clickTimeout);
  
  if (clickCount >= 5) {
    window.open('http://khan.linux-aios.com', '_blank');
    clickCount = 0;
  } else {
    clickTimeout = setTimeout(() => {
      clickCount = 0;
    }, 1500); // 1.5 second window to click 5 times
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const footer = document.createElement('footer');
  footer.className = 'app-footer';
  footer.textContent = 'MADE BY MOHAMMAD FAIZAN KHAN';
  footer.addEventListener('click', handleFooterClick);
  
  document.body.appendChild(footer);

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('SW registered:', reg.scope))
      .catch(err => console.warn('SW registration failed:', err));
  }
});
