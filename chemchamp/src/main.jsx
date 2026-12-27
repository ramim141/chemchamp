import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initErrorReporting } from './services/errorReporting'

initErrorReporting();

// Auto-recover once when a newly deployed build invalidates stale lazy chunks
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  try {
    const key = 'chemchamp_chunk_reload_at';
    const lastReload = Number(sessionStorage.getItem(key) || 0);
    if (Date.now() - lastReload > 30000) {
      sessionStorage.setItem(key, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

// Register Service Worker in production
if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('Service Worker registration warning:', err);
    });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
