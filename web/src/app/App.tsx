import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';

import { AppShell } from './AppShell';
import { AuthGate } from './AuthGate';
import { FeedbackHost } from './FeedbackHost';
import { queryClient } from './queryClient';
import { UpdatePrompt } from './StatusBanners';

/**
 * The /muestra sample page of the Interface v2 components: only in development and in the
 * E2E build (VITE_SHOWCASE). Elsewhere the condition is false at build time, so the page is
 * not even in the bundle.
 */
const ShowcasePage =
  import.meta.env.DEV || import.meta.env.VITE_SHOWCASE === 'true'
    ? lazy(() => import('./showcase/ShowcasePage'))
    : null;

/**
 * Data cache → router → session gate → shell. Every visible route renders the
 * same shell: the six sections live side by side in the Track, and the path
 * only says which one is in view (ADR-037).
 */
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {ShowcasePage && (
            <Route
              path="/muestra"
              element={
                <Suspense fallback={null}>
                  <ShowcasePage />
                </Suspense>
              }
            />
          )}
          <Route
            path="*"
            element={
              <AuthGate>
                <AppShell />
              </AuthGate>
            }
          />
        </Routes>
        <FeedbackHost />
        <UpdatePrompt />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
