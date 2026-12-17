import { describe, expect, it } from 'vitest';

import {
  attentionList,
  firstName,
  greetingFor,
  isJustSaved,
  parsePeriod,
  percentChange,
  shareOf,
  sortAlerts,
  type HomeAlert,
} from './home';

describe('greetingFor and firstName (RF-DSH-01)', () => {
  it('greets by the time of day', () => {
    expect([greetingFor(8), greetingFor(12), greetingFor(18), greetingFor(19)]).toEqual([
      'morning',
      'afternoon',
      'afternoon',
      'evening',
    ]);
  });

  it('uses the first name', () => {
    expect(firstName('  Ximena Ledezma ')).toBe('Ximena');
  });
});

describe('sortAlerts (F7-T03)', () => {
  const alert = (overrides: Partial<HomeAlert>): HomeAlert => ({
    kind: 'low_stock',
    severity: 'attention',
    entity: 'product',
    entityId: 'p',
    title: 'B',
    folio: null,
    amount: 1,
    dueDate: null,
    ...overrides,
  });

  it('puts urgent alerts first, then the soonest date', () => {
    const sorted = sortAlerts([
      alert({ title: 'low' }),
      alert({ title: 'upcoming', kind: 'upcoming_installment', dueDate: '2026-11-22' }),
      alert({ title: 'out', kind: 'out_of_stock', severity: 'urgent' }),
      alert({
        title: 'overdue',
        kind: 'overdue_installment',
        severity: 'urgent',
        dueDate: '2026-11-05',
      }),
    ]);
    expect(sorted.map((a) => a.title)).toEqual(['overdue', 'out', 'upcoming', 'low']);
  });
});

describe('parsePeriod (RF-DSH-02)', () => {
  it('keeps Hoy, 7 and 30 días and falls back to 7', () => {
    expect(parsePeriod('1')).toBe(1);
    expect(parsePeriod('30')).toBe(30);
    expect(parsePeriod(null)).toBe(7);
    expect(parsePeriod('15')).toBe(7);
    expect(parsePeriod('abc')).toBe(7);
  });
});

describe('percentChange (RF-DSH-03)', () => {
  it('compares with the previous period, rounded', () => {
    expect(percentChange(12000, 10000)).toBe(20);
    expect(percentChange(5000, 10000)).toBe(-50);
    expect(percentChange(10000, 30000)).toBe(-67);
  });

  it('has nothing to compare without earlier sales', () => {
    expect(percentChange(5000, 0)).toBeNull();
  });
});

describe('shareOf', () => {
  it('is a whole percent of the total, never above 100', () => {
    expect(shareOf(1, 3)).toBe(33);
    expect(shareOf(0, 0)).toBe(0);
    expect(shareOf(150, 100)).toBe(100);
  });
});

describe('attentionList (RF-DSH-05)', () => {
  const alert = (title: string, severity: 'urgent' | 'attention') => ({
    kind: 'low_stock' as const,
    severity,
    entity: 'product' as const,
    entityId: title,
    title,
    folio: null,
    amount: 1,
    dueDate: null,
  });
  const alerts = [
    alert('D', 'attention'),
    alert('A', 'urgent'),
    alert('B', 'attention'),
    alert('C', 'attention'),
  ];

  it('shows three, urgent first, and says there are more', () => {
    const list = attentionList(alerts, false);
    expect(list.shown.map((a) => a.title)).toEqual(['A', 'B', 'C']);
    expect(list).toMatchObject({ total: 4, hasMore: true });
  });

  it('shows all when asked', () => {
    expect(attentionList(alerts, true).shown).toHaveLength(4);
  });
});

describe('isJustSaved (RF-FB-07)', () => {
  const now = new Date('2026-12-17T15:00:00Z');
  it('marks what was saved in the last two minutes', () => {
    expect(isJustSaved('2026-12-17T14:59:00Z', now)).toBe(true);
    expect(isJustSaved('2026-12-17T14:57:00Z', now)).toBe(false);
  });
});
