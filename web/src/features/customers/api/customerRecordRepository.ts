import { z } from 'zod';

import { toAppError } from '@/shared/api/errors';
import { callRpc } from '@/shared/api/rpc';
import { supabase } from '@/shared/api/supabaseClient';

import type { CustomerListItem, CustomerRecord } from '../domain/customerRecord';

const listRowSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    phone_e164: z.string(),
    purchases: z.number().int(),
    total_bought: z.number().int(),
    balance: z.number().int(),
    overdue_amount: z.number().int(),
    last_purchase_at: z.string().nullable(),
  })
  .transform((row): CustomerListItem => ({
    id: row.id,
    name: row.name,
    phoneE164: row.phone_e164,
    purchases: row.purchases,
    totalBoughtColones: row.total_bought,
    balanceColones: row.balance,
    overdueColones: row.overdue_amount,
    lastPurchaseAt: row.last_purchase_at,
  }));

/** Every customer with their totals (Historial → Clientes). The list is filtered on the phone. */
export async function fetchCustomersList(): Promise<CustomerListItem[]> {
  const { data, error } = await supabase
    .from('v_customers_list')
    .select(
      'id, name, phone_e164, purchases, total_bought, balance, overdue_amount, last_purchase_at',
    )
    .order('last_purchase_at', { ascending: false, nullsFirst: false })
    .order('name');
  if (error) throw toAppError(error);
  return z.array(listRowSchema).parse(data);
}

const recordSchema = z
  .object({
    customer: z.object({
      id: z.string(),
      name: z.string(),
      phone_e164: z.string(),
      whatsapp_opt_in: z.boolean(),
      balance: z.number().int(),
      overdue_amount: z.number().int(),
    }),
    stats: z.object({
      purchases: z.number().int(),
      cash_count: z.number().int(),
      installments_count: z.number().int(),
      total_bought: z.number().int(),
      first_purchase_at: z.string().nullable(),
    }),
    top_products: z.array(
      z.object({ product_id: z.string(), name: z.string(), qty: z.number().int() }),
    ),
    recent_sales: z.array(
      z.object({
        id: z.string(),
        folio: z.number().int(),
        type: z.enum(['cash', 'installments']),
        source: z.string(),
        total: z.number().int(),
        balance: z.number().int(),
        status: z.enum(['cash', 'paid', 'pending', 'overdue', 'voided']),
        client_created_at: z.string(),
      }),
    ),
    on_time: z.object({ paid_on_time: z.number().int(), counted: z.number().int() }),
  })
  .transform((row): CustomerRecord => ({
    customer: {
      id: row.customer.id,
      name: row.customer.name,
      phoneE164: row.customer.phone_e164,
      whatsappOptIn: row.customer.whatsapp_opt_in,
      balanceColones: row.customer.balance,
      overdueColones: row.customer.overdue_amount,
    },
    purchases: row.stats.purchases,
    cashCount: row.stats.cash_count,
    installmentsCount: row.stats.installments_count,
    totalBoughtColones: row.stats.total_bought,
    firstPurchaseAt: row.stats.first_purchase_at,
    topProducts: row.top_products.map((product) => ({
      productId: product.product_id,
      name: product.name,
      qty: product.qty,
    })),
    recentSales: row.recent_sales.map((sale) => ({
      id: sale.id,
      folio: sale.folio,
      type: sale.type,
      isLegacy: sale.source === 'legacy_import',
      totalColones: sale.total,
      balanceColones: sale.balance,
      status: sale.status,
      clientCreatedAt: sale.client_created_at,
    })),
    onTime: { paidOnTime: row.on_time.paid_on_time, counted: row.on_time.counted },
  }));

/** The customer record (get_customer_detail): what they buy, how they pay, what they owe. */
export async function fetchCustomerRecord(customerId: string): Promise<CustomerRecord> {
  return recordSchema.parse(await callRpc('get_customer_detail', { p_id: customerId }));
}
