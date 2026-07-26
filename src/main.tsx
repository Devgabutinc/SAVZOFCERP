// Ensure fetch property is writable on window to prevent errors from third-party polyfills
try {
  if (typeof window !== 'undefined' && window.fetch) {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch') || Object.getOwnPropertyDescriptor(Object.getPrototypeOf(window), 'fetch');
    if (!desc || !desc.set) {
      let _fetch = window.fetch;
      Object.defineProperty(window, 'fetch', {
        configurable: true,
        enumerable: true,
        get: () => _fetch,
        set: (fn) => { _fetch = fn; }
      });
    }
  }
} catch (e) {
  // Ignore guard failure if already configured
}

import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

