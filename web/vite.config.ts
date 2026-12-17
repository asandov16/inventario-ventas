import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Generic installed-app name (D-19). Overridable per environment through VITE_APP_NAME.
const DEFAULT_APP_NAME = 'Inventario y Ventas';
const BRAND_COLOR = '#5b2a5e';
const BACKGROUND_COLOR = '#f7f3ee';

/**
 * supabase-js builds its endpoints from the project URL (new URL('auth/v1', url)), so a
 * URL with a path such as …/rest/v1/ silently breaks sign-in. Fail the build instead.
 */
function assertBareSupabaseUrl(url: string | undefined) {
  if (!url) return;
  const parsed = new URL(url);
  if (parsed.pathname.replace(/\/+$/, '') !== '' || parsed.search || parsed.hash) {
    throw new Error('VITE_SUPABASE_URL must be the bare project URL (https://<ref>.supabase.co)');
  }
}

/**
 * Security headers (F8-T10). The only other origins the app talks to are this build's
 * Supabase project (HTTPS and its Realtime WebSocket) and, when error reporting is on,
 * the Sentry address of its DSN; everything else is the site itself.
 */
function securityHeaders(
  supabaseUrl: string | undefined,
  sentryDsn: string | undefined,
): Record<string, string> {
  const supabase = supabaseUrl ? new URL(supabaseUrl).origin : null;
  const realtime = supabase?.replace(/^http/, 'ws') ?? null;
  const sentry = sentryDsn ? new URL(sentryDsn).origin : null;
  const connect = ["'self'", supabase, realtime, sentry].filter(Boolean).join(' ');
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  };
}

/**
 * Writes dist/_headers for Cloudflare Pages: the security headers on every path, long
 * caching for hashed assets, and no caching for the service worker so updates arrive.
 */
function pagesHeadersFile(headers: Record<string, string>): Plugin {
  const lines = [
    '/*',
    ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`),
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '/sw.js',
    '  Cache-Control: no-cache',
    '',
  ];
  return {
    name: 'pages-headers-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: lines.join('\n') });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  assertBareSupabaseUrl(env.VITE_SUPABASE_URL);
  const appName = env.VITE_APP_NAME ?? DEFAULT_APP_NAME;
  process.env.VITE_APP_NAME = appName;
  const headers = securityHeaders(env.VITE_SUPABASE_URL, env.VITE_SENTRY_DSN);

  return {
    // `vite preview` (the E2E server) sends the same headers, so every test runs under the CSP.
    preview: { headers },
    plugins: [
      react(),
      pagesHeadersFile(headers),
      // Installable app (F3-T09, RF-UX-11/12): manifest, provisional icons and a
      // cached shell. The new-version prompt lives in app/UpdatePrompt.tsx.
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['icons/apple-touch-icon.png'],
        manifest: {
          name: appName,
          short_name: appName.length > 12 ? (appName.split(' ')[0] ?? appName) : appName,
          lang: 'es',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: BRAND_COLOR,
          background_color: BACKGROUND_COLOR,
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: '/icons/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Only the app shell is cached; data always comes from the database (ADR-005).
          globPatterns: ['**/*.{js,css,html,png,svg,ico,webmanifest}'],
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      // Maps are made for Sentry but not linked from the code; the deploy deletes them
      // after the release uploads them, so they are never served (plan PR 3).
      sourcemap: 'hidden',
    },
  };
});
