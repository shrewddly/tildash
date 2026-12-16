import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Rubik: только нужные наборы глифов — латиница с диакритикой (ğ, ñ, ş, ı) и кириллица.
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-ext-400.css';
import '@fontsource/rubik/cyrillic-400.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-ext-500.css';
import '@fontsource/rubik/cyrillic-500.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/latin-ext-700.css';
import '@fontsource/rubik/cyrillic-700.css';
import '@fontsource/rubik/latin-800.css';
import '@fontsource/rubik/latin-ext-800.css';
import '@fontsource/rubik/cyrillic-800.css';
import './styles/base.css';
import './styles/screens.css';
import { App } from './App';
import { StoreProvider } from './lib/store';

const container = document.getElementById('root');
if (!container) throw new Error('Не найден корневой элемент #root');

createRoot(container).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);

// Service worker подключается только в production-сборке и только если браузер его поддерживает.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const swUrl = new URL('sw.js', document.baseURI).href;
    navigator.serviceWorker.register(swUrl).catch(() => {
      // Без service worker приложение продолжает работать, просто не кэшируется для офлайна.
    });
  });
}
