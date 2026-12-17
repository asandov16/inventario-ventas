/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Sentry project address (public by design, D6). Empty: no error reporting. */
  readonly VITE_SENTRY_DSN?: string;
  /** Release name for Sentry (the git tag in production). */
  readonly VITE_APP_VERSION?: string;
  /** Environment name for Sentry: production, staging… */
  readonly VITE_APP_ENV?: string;
  /** 'true' only in the E2E build: registers the /muestra sample page (always on in dev). */
  readonly VITE_SHOWCASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
