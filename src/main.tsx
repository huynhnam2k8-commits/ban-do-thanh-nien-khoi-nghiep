import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import './index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StartupProvider } from './context/StartupContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StartupProvider>
      <App />
    </StartupProvider>
  </StrictMode>,
);

// PWA: chỉ đăng ký service worker ở bản build (GitHub Pages)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => undefined));
}
