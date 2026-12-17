// Must stay the first import: configures Zod before any schema module runs.
import './zodConfig';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@/shared/styles/tokens.css';
import { App } from './App';
import { reportError, startMonitoring } from './monitoring';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

startMonitoring();

// Errors that break a screen are reported too (only when monitoring is on).
createRoot(rootElement, {
  onUncaughtError: (error, info) => {
    console.error(error, info.componentStack);
    reportError(error);
  },
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
