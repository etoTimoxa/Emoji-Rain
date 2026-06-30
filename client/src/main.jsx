import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import App from './App';
import './index.css';

try {
  const rootEl = document.getElementById('root');
  if (!rootEl) throw new Error('Элемент #root не найден');

  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} catch (err) {
  if (window.__emojiRainBootError) {
    window.__emojiRainBootError(err.message || String(err));
  }
  console.error(err);
}
