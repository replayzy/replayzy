import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource/lilita-one/latin-400.css';
import './styles/index.css';
import { App } from './app/App';
import { cleanPath } from './platform/seo/seo';
import { BASE, preferredUrl } from './i18n/lang';

const root = document.getElementById('root');
if (!root) throw new Error('Falta #root en index.html');

// Si se publica una versión mientras alguien tiene la web abierta, los trozos
// antiguos ya no existen: se recarga una vez para coger los nuevos.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'replayzy:recarga';
  try {
    if (Date.now() - Number(sessionStorage.getItem(key) ?? 0) < 30_000) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

const app = (
  <StrictMode>
    <BrowserRouter basename={BASE || '/'}><App /></BrowserRouter>
  </StrictMode>
);

// Solo se hidrata si el HTML recibido es exactamente el de esta dirección. Con
// parámetros (?q=, ?reto=) o con la página de respaldo se pinta desde cero.
const prerendered = root.dataset.route;
const preferred = preferredUrl(window.location);
if (preferred) {
  window.location.replace(preferred);
} else if (prerendered === cleanPath(window.location.pathname) && window.location.search === '') {
  hydrateRoot(root, app);
} else {
  root.replaceChildren();
  createRoot(root).render(app);
}
