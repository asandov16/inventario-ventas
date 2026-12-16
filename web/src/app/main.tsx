// Must stay the first import: configures Zod before any schema module runs.
import './zodConfig';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@/shared/styles/tokens.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
