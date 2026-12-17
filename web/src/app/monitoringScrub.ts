/**
 * Removes personal data from an error report before it leaves the phone (F9-T06, Ley 8968).
 * Pure functions over plain objects, so they are tested without loading Sentry.
 *
 * Phones, e-mails, colón amounts and tokens are replaced in every text. URLs keep only their
 * address (the query can carry what someone typed in a search). Request headers, cookies,
 * user data and free-form extras are dropped.
 */

// Only a number standing alone: never 8 digits inside an ID, a UUID or a hashed file name.
const PHONE = /(?<![\w+-])(?:\+?506[\s-]?)?\d{4}[\s-]?\d{4}(?![\w-])/g;
const EMAIL = /[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}/gi;
const MONEY = /₡\s?\d[\d.,\s]*\d|₡\s?\d/g; // \s includes the narrow spaces of es-CR amounts
const TOKEN = /eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_(?:publishable|secret)_[\w-]+/g;

/**
 * Technical fields Sentry needs exactly as they are (IDs, versions, times, code locations).
 * They never hold personal data, and changing them makes Sentry reject the report.
 */
const TECHNICAL_KEYS = new Set([
  'event_id',
  'trace_id',
  'span_id',
  'parent_span_id',
  'debug_id',
  'code_id',
  'release',
  'dist',
  'environment',
  'platform',
  'level',
  'timestamp',
  'start_timestamp',
  'sdk',
  'filename',
  'abs_path',
  'function',
  'module',
  'mechanism',
]);

/** Keys whose values never leave the phone, wherever they appear in the report. */
const DROPPED_KEYS = new Set([
  'user',
  'extra',
  'cookies',
  'headers',
  'query_string',
  'data',
  'body',
]);

export function scrubText(text: string): string {
  return text
    .replace(TOKEN, '[token]')
    .replace(EMAIL, '[correo]')
    .replace(MONEY, '₡[monto]')
    .replace(PHONE, '[teléfono]');
}

/** Address without query or fragment: "https://x.supabase.co/rest/v1/v_sales_list?…" keeps the path. */
export function scrubUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return scrubText(cut === -1 ? url : url.slice(0, cut));
}

function scrubValue(value: unknown, key: string | null): unknown {
  if (typeof value === 'string') {
    return key === 'url' || key === 'from' || key === 'to' ? scrubUrl(value) : scrubText(value);
  }
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, null));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [childKey, child] of Object.entries(value)) {
      if (DROPPED_KEYS.has(childKey)) continue;
      if (TECHNICAL_KEYS.has(childKey)) {
        out[childKey] = child;
        continue;
      }
      out[childKey] = scrubValue(child, childKey);
    }
    return out;
  }
  return value;
}

/** A copy of an error report or breadcrumb with personal data removed. */
export function scrubReport<T extends object>(report: T): T {
  return scrubValue(report, null) as T;
}
