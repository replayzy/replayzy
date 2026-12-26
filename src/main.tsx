import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/figtree/wght.css';
import '@fontsource/lilita-one/latin-400.css';
import './styles/index.css';
import { App } from './app/App';
import { cleanPath } from './platform/seo/seo';

const root = document.getElementById('root');
if (!root) throw new Error('Falta #root en index.html');

const app = (
  <StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </StrictMode>
);

// Solo se hidrata si el HTML recibido es exactamente el de esta dirección. Con
// parámetros (?q=, ?reto=) o con la página de respaldo se pinta desde cero.
const prerendered = root.dataset.route;
if (prerendered === cleanPath(window.location.pathname) && window.location.search === '') {
  hydrateRoot(root, app);
} else {
  root.replaceChildren();
  createRoot(root).render(app);
}
