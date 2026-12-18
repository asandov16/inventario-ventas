import { afterEach, describe, expect, it, vi } from 'vitest';

import { practice } from './practice';

describe('practice mode (ADR-047)', () => {
  afterEach(() => {
    practice.stop();
  });

  it('is off until a guide starts it', () => {
    expect(practice.isActive()).toBe(false);
    practice.start();
    expect(practice.isActive()).toBe(true);
    practice.stop();
    expect(practice.isActive()).toBe(false);
  });

  it('puts back what was registered when it ends', () => {
    let cart = ['aretes'];
    const unregister = practice.register(() => {
      const copy = [...cart];
      return () => {
        cart = copy;
      };
    });
    practice.start();
    cart = ['aretes', 'perfume'];
    practice.stop();
    expect(cart).toEqual(['aretes']);
    unregister();
  });

  it('tells the guide when a save was refused', () => {
    const listener = vi.fn();
    const off = practice.onBlocked(listener);
    practice.blocked();
    expect(listener).toHaveBeenCalledOnce();
    off();
  });
});
