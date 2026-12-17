/** Inicio (CU-12, CU-13): what the screen shows, decided without React or the network. */

export type Greeting = 'morning' | 'afternoon' | 'evening';

/** "Buenos días" before noon, "Buenas tardes" until 7 p. m., then "Buenas noches". */
export function greetingFor(hour: number): Greeting {
  if (hour < 12) return 'morning';
  return hour < 19 ? 'afternoon' : 'evening';
}

/** The first name of "Ximena Ledezma". */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

// ---- Actividad (F7-T02) ----

export type ActivityType =
  | 'sale'
  | 'legacy_balance'
  | 'payment'
  | 'void'
  | 'restock'
  | 'adjustment'
  | 'product_created'
  | 'customer_created'
  | 'reminder'
  | 'customer_updated';

export interface ActivityEntry {
  id: number;
  type: ActivityType;
  entity: 'sale' | 'product' | 'customer';
  entityId: string;
  amountColones: number | null;
  data: Record<string, unknown>;
  actorName: string | null;
  createdAt: string;
}

const ICONS: Record<ActivityType, string> = {
  sale: '🛍️',
  legacy_balance: '📒',
  payment: '💵',
  void: '↩️',
  restock: '📦',
  adjustment: '✏️',
  product_created: '✨',
  customer_created: '👤',
  reminder: '💬',
  customer_updated: '📝',
};

export function activityIcon(type: ActivityType): string {
  return ICONS[type];
}

/** A text value from the entry's data, or null. */
export function dataText(entry: ActivityEntry, key: string): string | null {
  const value = entry.data[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return null;
}

/** A number from the entry's data, or null. */
/** A list of strings from an entry's data, e.g. the fields of customer_updated. */
export function dataList(entry: ActivityEntry, key: string): string[] {
  const value = entry.data[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function dataNumber(entry: ActivityEntry, key: string): number | null {
  const value = entry.data[key];
  return typeof value === 'number' ? value : null;
}

// ---- Estado (F7-T03) ----

export type AlertKind =
  'overdue_installment' | 'upcoming_installment' | 'out_of_stock' | 'low_stock';

export interface HomeAlert {
  kind: AlertKind;
  severity: 'urgent' | 'attention';
  entity: 'sale' | 'product';
  entityId: string;
  title: string;
  folio: number | null;
  amount: number | null;
  dueDate: string | null;
}

/** Urgent first; within a level, the soonest date, then by name (v_alerts has no order). */
export function sortAlerts(alerts: readonly HomeAlert[]): HomeAlert[] {
  return [...alerts].sort(
    (a, b) =>
      Number(b.severity === 'urgent') - Number(a.severity === 'urgent') ||
      (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
      a.title.localeCompare(b.title, 'es'),
  );
}

/** Anything saved this recently is highlighted in "Lo último que pasó" (RF-FB-07). */
export const JUST_SAVED_MS = 2 * 60 * 1000;

export function isJustSaved(createdAt: string, now: Date): boolean {
  const age = now.getTime() - new Date(createdAt).getTime();
  return age >= -JUST_SAVED_MS && age <= JUST_SAVED_MS;
}

/** "Necesita atención" (RF-DSH-05): urgent first, three unless the person asks for all. */
export const ATTENTION_PREVIEW = 3;

export function attentionList(
  alerts: readonly HomeAlert[],
  showAll: boolean,
): { shown: HomeAlert[]; total: number; hasMore: boolean } {
  const sorted = sortAlerts(alerts);
  return {
    shown: showAll ? sorted : sorted.slice(0, ATTENTION_PREVIEW),
    total: sorted.length,
    hasMore: sorted.length > ATTENTION_PREVIEW,
  };
}

// ---- The dashboard (ADR-046, RF-DSH-02 to 10) ----

/** Hoy, 7 días or 30 días. */
export type Period = 1 | 7 | 30;

export const PERIODS: readonly Period[] = [1, 7, 30];
export const DEFAULT_PERIOD: Period = 7;

/** The period remembered on the phone; anything unknown falls back to 7 días. */
export function parsePeriod(raw: string | null): Period {
  const value = Number(raw);
  return (PERIODS as readonly number[]).includes(value) ? (value as Period) : DEFAULT_PERIOD;
}

export interface CategorySales {
  categoryId: string;
  category: string;
  prefix: string;
  units: number;
  amountColones: number;
}

export interface Analytics {
  days: Period;
  soldColones: number;
  salesCount: number;
  soldPreviousColones: number;
  salesCountPrevious: number;
  averageSaleColones: number;
  collectedColones: number;
  paymentsCount: number;
  /** Only with analytics.profit; null otherwise. */
  grossProfitColones: number | null;
  marginPct: number | null;
  /** By hour for Hoy, by day otherwise. */
  trend: number[];
  mix: {
    cashColones: number;
    installmentsColones: number;
    cashCount: number;
    installmentsCount: number;
  };
  topProducts: { productId: string; name: string; qty: number; amountColones: number }[];
  byCategory: CategorySales[];
}

/** ▲/▼ whole percent against the previous period; null when there is nothing to compare. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** A part as a whole percent of a total (0 when the total is 0), capped at 100. */
export function shareOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}
