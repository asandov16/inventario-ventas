import { describe, expect, it } from 'vitest';

import { legacyProfileRedirect, SECTIONS, sectionIndexForPath } from './sections';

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
