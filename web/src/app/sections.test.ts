import { describe, expect, it } from 'vitest';

import {
  legacyAccountRedirect,
  legacyProfileRedirect,
  SECTIONS,
  sectionIndexForPath,
} from './sections';

describe('sections (Interface v2, ADR-044)', () => {
  it('has five sections and no Perfil', () => {
    expect(SECTIONS.map((section) => section.path)).toEqual([
      '/',
      '/vender',
      '/historial',
      '/por-cobrar',
      '/inventario',
    ]);
  });

  it('sends an old /perfil address to Inicio with the Perfil sheet', () => {
    expect(legacyProfileRedirect('/perfil')).toBe('/?perfil=1');
    expect(legacyProfileRedirect('/perfil/')).toBe('/?perfil=1');
    expect(legacyProfileRedirect('/vender')).toBeNull();
    expect(sectionIndexForPath('/perfil')).toBe(0);
  });
});

describe('legacyAccountRedirect (ADR-045)', () => {
  it('turns ?cuenta=<id> into ?venta=<id> and keeps the rest', () => {
    expect(legacyAccountRedirect('?cuenta=abc', 'venta')).toBe('?venta=abc');
    expect(legacyAccountRedirect('?x=1&cuenta=abc', 'venta')).toBe('?x=1&venta=abc');
  });

  it('leaves other addresses alone', () => {
    expect(legacyAccountRedirect('', 'venta')).toBeNull();
    expect(legacyAccountRedirect('?venta=abc', 'venta')).toBeNull();
  });
});
