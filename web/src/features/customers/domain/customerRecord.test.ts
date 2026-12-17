import { describe, expect, it } from 'vitest';

import { filterCustomers, type CustomerListItem } from './customerRecord';

const customer = (
  name: string,
  phone: string,
  lastPurchaseAt: string | null,
): CustomerListItem => ({
  id: name,
  name,
  phoneE164: `+506${phone}`,
  purchases: lastPurchaseAt ? 1 : 0,
  totalBoughtColones: 0,
  balanceColones: 0,
  overdueColones: 0,
  lastPurchaseAt,
});

const LIST = [
  customer('Zoila Prueba', '12300001', null),
  customer('Ángela Prueba', '12300002', '2026-12-01T15:00:00Z'),
  customer('Bruno Prueba', '12300003', '2026-12-10T15:00:00Z'),
  customer('Ana Prueba', '12300004', null),
];

describe('filterCustomers', () => {
  it('lists the most recent purchase first and customers without purchases last by name', () => {
    expect(filterCustomers(LIST, '').map((c) => c.name)).toEqual([
      'Bruno Prueba',
      'Ángela Prueba',
      'Ana Prueba',
      'Zoila Prueba',
    ]);
  });

  it('finds names without accents or case', () => {
    expect(filterCustomers(LIST, 'ANGELA').map((c) => c.name)).toEqual(['Ángela Prueba']);
  });

  it('finds phone digits from 3 numbers on, with or without the dash', () => {
    expect(filterCustomers(LIST, '0003').map((c) => c.name)).toEqual(['Bruno Prueba']);
    expect(filterCustomers(LIST, '1230-0004').map((c) => c.name)).toEqual(['Ana Prueba']);
    expect(filterCustomers(LIST, '12')).toEqual([]);
  });

  it('does not change the list it receives', () => {
    const copy = [...LIST];
    filterCustomers(LIST, '');
    expect(LIST).toEqual(copy);
  });
});
