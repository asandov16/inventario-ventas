import { AppError } from '@/shared/api/errors';

import { scrubReport } from './monitoringScrub';
import type * as SentryClient from './sentryClient';

/**
 * Error reporting with Sentry (F8-T09, plan D6). Off unless the build has VITE_SENTRY_DSN,
 * which only production sets. Sentry loads after the app is idle, as its own file, so it
 * never slows the first screen; errors from before that wait in a short queue.
 */
const DSN = import.meta.env.VITE_SENTRY_DSN ?? '';
const MAX_QUEUED = 10;

/** Workflows pass unset values as empty strings. */
function nonEmpty(value: string | undefined): string | undefined {
  return value === undefined || value === '' ? undefined : value;
}

type SentryModule = typeof SentryClient;

let sentry: SentryModule | null = null;
const queued: unknown[] = [];

/**
 * Only bugs are worth a report. A business rule, no internet or an expired session are
 * expected and already explained on screen.
 */
export function isReportable(error: unknown): boolean {
  return !(error instanceof AppError) || error.kind === 'unknown';
}

export function reportError(error: unknown): void {
  if (!DSN || !isReportable(error)) return;
  if (sentry) sentry.captureException(error);
  else if (queued.length < MAX_QUEUED) queued.push(error);
}

export function startMonitoring(): void {
  if (!DSN) return;
  const load = () => {
    void import('./sentryClient').then((module) => {
      module.init({
        dsn: DSN,
        environment: nonEmpty(import.meta.env.VITE_APP_ENV) ?? 'production',
        release: nonEmpty(import.meta.env.VITE_APP_VERSION),
        // Nothing personal is collected at the source; scrubReport is the second layer.
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
        // Errors only: no performance tracing, no session replay.
        tracesSampleRate: 0,
        beforeSend: (event, hint) =>
          isReportable(hint.originalException) ? scrubReport(event) : null,
        beforeBreadcrumb: (breadcrumb) =>
          // What was printed to the console can carry anything: it stays on the phone.
          breadcrumb.category === 'console' ? null : scrubReport(breadcrumb),
      });
      sentry = module;
      for (const error of queued.splice(0)) module.captureException(error);
    });
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 5000 });
  else setTimeout(load, 2000);
}
