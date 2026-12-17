import { normalizeSearch } from '@/shared/domain/search';

/** One row of Historial → Clientes (v_customers_list). */
export interface CustomerListItem {
  id: string;
  name: string;
  phoneE164: string;
  purchases: number;
  totalBoughtColones: number;
  balanceColones: number;
  overdueColones: number;
  /** Null when the customer has no purchases (or only voided ones). */
  lastPurchaseAt: string | null;
}

export type RecentSaleStatus = 'cash' | 'paid' | 'pending' | 'overdue' | 'voided';

export interface CustomerRecentSale {
  id: string;
  folio: number;
  type: 'cash' | 'installments';
  isLegacy: boolean;
  totalColones: number;
  balanceColones: number;
  status: RecentSaleStatus;
  clientCreatedAt: string;
}

/** The customer record (ficha del cliente): facts only, as the database returned them. */
export interface CustomerRecord {
  customer: {
    id: string;
    name: string;
    phoneE164: string;
    whatsappOptIn: boolean;
    balanceColones: number;
    overdueColones: number;
  };
  purchases: number;
  cashCount: number;
  installmentsCount: number;
  totalBoughtColones: number;
  firstPurchaseAt: string | null;
  topProducts: { productId: string; name: string; qty: number }[];
  recentSales: CustomerRecentSale[];
  onTime: { paidOnTime: number; counted: number };
}

/**
 * Filters the list by name (without accents) or by phone digits (3 or more), keeping
 * the order: most recent purchase first, customers without purchases last by name.
 */
export function filterCustomers(
  customers: readonly CustomerListItem[],
  query: string,
): CustomerListItem[] {
  const text = normalizeSearch(query);
  const digits = query.replace(/\D/g, '');
  const matches =
    text === ''
      ? [...customers]
      : customers.filter(
          (customer) =>
            normalizeSearch(customer.name).includes(text) ||
            (digits.length >= 3 && customer.phoneE164.includes(digits)),
        );
  return matches.sort(byLastPurchase);
}

function byLastPurchase(a: CustomerListItem, b: CustomerListItem): number {
  if (a.lastPurchaseAt !== b.lastPurchaseAt) {
    if (a.lastPurchaseAt === null) return 1;
    if (b.lastPurchaseAt === null) return -1;
    return b.lastPurchaseAt.localeCompare(a.lastPurchaseAt);
  }
  return a.name.localeCompare(b.name, 'es');
}
