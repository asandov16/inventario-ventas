import { describe, expect, it } from 'vitest';

import { GUIDE_TARGETS } from '@/shared/domain/guideTargets';

import { buildGuide, GUIDE_ORDER } from '../domain/guides';
import { availableGuides, guideById } from './useGuides';

describe('guideById', () => {
  it.each(GUIDE_ORDER)('%s has text for every step and only known targets', (id) => {
    const guide = guideById(id);
    const known = new Set<string>(Object.values(GUIDE_TARGETS));
    expect(guide.steps.length).toBeGreaterThan(1);
    for (const step of guide.steps) {
      expect(step.title).not.toBe('');
      expect(step.body).not.toBe('');
      if (step.target !== null) expect(known.has(step.target)).toBe(true);
    }
  });

  it('starts the welcome tour on Inicio and ends on the help button', () => {
    const steps = guideById('welcome').steps;
    expect(steps[0]?.path).toBe('/');
    expect(steps.at(-1)?.target).toBe(GUIDE_TARGETS.help);
  });
});

describe('availableGuides', () => {
  it('shows a seller only what a seller can do', () => {
    const seller = new Set(['sales.create', 'sales.read', 'payments.create', 'reminders.send']);
    expect(availableGuides((code) => seller.has(code)).map((guide) => guide.id)).toEqual([
      'welcome',
      'sellCash',
      'sellInstallments',
      'payment',
      'customerRecord',
    ]);
  });

  it('shows an Administrador every guide', () => {
    expect(availableGuides(() => true).map((guide) => guide.id)).toEqual([...GUIDE_ORDER]);
  });

  it('always offers the welcome tour', () => {
    expect(availableGuides(() => false).map((guide) => guide.id)).toEqual(['welcome']);
  });
});

describe('buildGuide', () => {
  it('refuses text that does not match the steps', () => {
    expect(() =>
      buildGuide('restock', { title: 'x', summary: 'x', steps: [{ title: 'a', body: 'b' }] }),
    ).toThrow('restock');
  });
});

describe('targets marked outside the features', () => {
  it('match the names the app shell writes (TabBar: tab-<section id>, Header: help)', () => {
    const shell = ['home', 'sell', 'history', 'receivables', 'inventory', 'profile'].map(
      (id) => `tab-${id}`,
    );
    const known = new Set<string>(Object.values(GUIDE_TARGETS));
    for (const name of [...shell, 'help']) expect(known.has(name)).toBe(true);
  });
});
