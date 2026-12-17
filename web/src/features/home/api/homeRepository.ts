import { z } from 'zod';

import { toAppError } from '@/shared/api/errors';
import { callRpc } from '@/shared/api/rpc';
import { supabase } from '@/shared/api/supabaseClient';

import type { ActivityEntry, ActivityType, Analytics, HomeAlert, Period } from '../domain/home';

const money = z.number().int();

const ACTIVITY_TYPES = [
  'sale',
  'legacy_balance',
  'payment',
  'void',
  'restock',
  'adjustment',
  'product_created',
  'customer_created',
  'reminder',
  'customer_updated',
] as const satisfies readonly ActivityType[];

function isKnownType(type: string): type is ActivityType {
  return (ACTIVITY_TYPES as readonly string[]).includes(type);
}

const activitySchema = z
  .object({
    id: z.number().int(),
    // A type this version does not know (from a newer database) is skipped, not fatal.
    type: z.string(),
    entity: z.enum(['sale', 'product', 'customer']),
    entity_id: z.string(),
    amount: money.nullable(),
    data: z.record(z.string(), z.unknown()),
    actor_name: z.string().nullable(),
    created_at: z.string(),
  })
  .transform((row): ActivityEntry | null => {
    if (!isKnownType(row.type)) return null;
    return {
      id: row.id,
      type: row.type,
      entity: row.entity,
      entityId: row.entity_id,
      amountColones: row.amount,
      data: row.data,
      actorName: row.actor_name,
      createdAt: row.created_at,
    };
  });

export const ACTIVITY_PAGE_SIZE = 30;

export interface ActivityPage {
  entries: ActivityEntry[];
  hasMore: boolean;
}

/** Actividad (v_activity, F7-T02): newest first; the cursor is the last id (it only grows). */
export async function fetchActivityPage(beforeId: number | null): Promise<ActivityPage> {
  let query = supabase
    .from('v_activity')
    .select('id, type, entity, entity_id, amount, data, actor_name, created_at');
  if (beforeId !== null) query = query.lt('id', beforeId);
  const { data, error } = await query
    .order('id', { ascending: false })
    .limit(ACTIVITY_PAGE_SIZE + 1);
  if (error) throw toAppError(error);
  const rows = z.array(activitySchema).parse(data);
  const entries = rows
    .slice(0, ACTIVITY_PAGE_SIZE)
    .filter((entry): entry is ActivityEntry => entry !== null);
  return { entries, hasMore: rows.length > ACTIVITY_PAGE_SIZE };
}

const alertSchema = z
  .object({
    kind: z.enum(['overdue_installment', 'upcoming_installment', 'out_of_stock', 'low_stock']),
    severity: z.enum(['urgent', 'attention']),
    entity: z.enum(['sale', 'product']),
    entity_id: z.string(),
    title: z.string(),
    folio: z.number().int().nullable(),
    amount: z.number().int().nullable(),
    due_date: z.string().nullable(),
  })
  .transform((row): HomeAlert => ({
    kind: row.kind,
    severity: row.severity,
    entity: row.entity,
    entityId: row.entity_id,
    title: row.title,
    folio: row.folio,
    amount: row.amount,
    dueDate: row.due_date,
  }));

/** Estado (v_alerts, CU-12). */
export async function fetchAlerts(): Promise<HomeAlert[]> {
  const { data, error } = await supabase
    .from('v_alerts')
    .select('kind, severity, entity, entity_id, title, folio, amount, due_date');
  if (error) throw toAppError(error);
  return z.array(alertSchema).parse(data);
}

const analyticsSchema = z
  .object({
    status: z.literal('ok'),
    days: z.union([z.literal(1), z.literal(7), z.literal(30)]),
    sold: money,
    sales_count: z.number().int(),
    sold_previous: money,
    sales_count_previous: z.number().int(),
    average_sale: money,
    collected: money,
    payments_count: z.number().int(),
    gross_profit: money.nullable().optional(),
    margin_pct: z.number().nullable().optional(),
    daily: z.array(z.object({ date: z.string(), cash: money, installments: money })),
    hourly: z.array(z.object({ hour: z.number().int(), sold: money })).nullable(),
    mix: z.object({
      cash: money,
      installments: money,
      cash_count: z.number().int(),
      installments_count: z.number().int(),
    }),
    top_products: z.array(
      z.object({ product_id: z.string(), name: z.string(), qty: z.number().int(), amount: money }),
    ),
    by_category: z.array(
      z.object({
        category_id: z.string(),
        category: z.string(),
        prefix: z.string(),
        units: z.number().int(),
        amount: money,
      }),
    ),
  })
  .transform((row): Analytics => ({
    days: row.days,
    soldColones: row.sold,
    salesCount: row.sales_count,
    soldPreviousColones: row.sold_previous,
    salesCountPrevious: row.sales_count_previous,
    averageSaleColones: row.average_sale,
    collectedColones: row.collected,
    paymentsCount: row.payments_count,
    grossProfitColones: row.gross_profit ?? null,
    marginPct: row.margin_pct ?? null,
    trend: row.hourly
      ? row.hourly.map((hour) => hour.sold)
      : row.daily.map((day) => day.cash + day.installments),
    mix: {
      cashColones: row.mix.cash,
      installmentsColones: row.mix.installments,
      cashCount: row.mix.cash_count,
      installmentsCount: row.mix.installments_count,
    },
    topProducts: row.top_products.map((product) => ({
      productId: product.product_id,
      name: product.name,
      qty: product.qty,
      amountColones: product.amount,
    })),
    byCategory: row.by_category.map((category) => ({
      categoryId: category.category_id,
      category: category.category,
      prefix: category.prefix,
      units: category.units,
      amountColones: category.amount,
    })),
  }));

/** The dashboard (get_analytics, ADR-046): profit and margin only with analytics.profit. */
export async function fetchAnalytics(days: Period): Promise<Analytics> {
  return analyticsSchema.parse(await callRpc('get_analytics', { p_days: days }));
}

const badgeSchema = z.object({
  status: z.literal('ok'),
  overdue_accounts: z.number().int(),
  stock_alerts: z.number().int(),
});

export interface BadgeCounts {
  overdueAccounts: number;
  stockAlerts: number;
}

/** Red counters of the tab bar (get_badge_counts, RF-UX-04). */
export async function fetchBadgeCounts(): Promise<BadgeCounts> {
  const row = badgeSchema.parse(await callRpc('get_badge_counts', {}));
  return { overdueAccounts: row.overdue_accounts, stockAlerts: row.stock_alerts };
}
