// The two Sentry functions the app uses, in their own module so the build keeps only
// what they need (loaded on demand by monitoring.ts, only when a DSN is set).
export { captureException, init } from '@sentry/react';
