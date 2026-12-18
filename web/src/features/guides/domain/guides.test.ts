import { describe, expect, it } from 'vitest';

import { tapOutcome } from './guides';

const nowhere = { inCard: false, inTarget: false, inAllowed: false };

describe('tapOutcome (ADR-047, RF-GUI-02/03)', () => {
  it('always lets the card work (Salir, Atrás, Siguiente)', () => {
    expect(tapOutcome('look', { ...nowhere, inCard: true })).toBe('pass');
    expect(tapOutcome('tap', { ...nowhere, inCard: true })).toBe('pass');
  });

  it('moves a tap step on when the highlighted element is tapped', () => {
    expect(tapOutcome('tap', { ...nowhere, inTarget: true })).toBe('pass-and-advance');
  });

  it('lets a reach step use its element without moving on', () => {
    expect(tapOutcome('reach', { ...nowhere, inTarget: true })).toBe('pass');
  });

  it('keeps a look step read-only, except for its allowed zone', () => {
    expect(tapOutcome('look', { ...nowhere, inTarget: true })).toBe('block');
    expect(tapOutcome('look', { ...nowhere, inAllowed: true })).toBe('pass');
  });

  it('blocks taps anywhere else', () => {
    expect(tapOutcome('tap', nowhere)).toBe('block');
    expect(tapOutcome('reach', nowhere)).toBe('block');
    expect(tapOutcome('look', nowhere)).toBe('block');
  });
});
