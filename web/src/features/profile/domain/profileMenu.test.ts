import { describe, expect, it } from 'vitest';

import { profileMenu, profileViewFromParam } from './profileMenu';

const seller = new Set(['sales.create', 'sales.read', 'payments.create', 'customers.edit']);
const has = (codes: Set<string>) => (code: string) => codes.has(code);

describe('profileMenu', () => {
  it('gives a seller only "Mi cuenta"', () => {
    expect(profileMenu(has(seller))).toEqual({
      account: ['permisos', 'contrasena', 'privacidad', 'guias'],
      business: [],
    });
  });

  it('gives an Administrador the three business rows', () => {
    expect(profileMenu(() => true).business).toEqual(['negocio', 'datos', 'usuarios']);
  });

  it('shows Datos with either the backup or the notebook permission', () => {
    expect(profileMenu(has(new Set(['legacy_balances.import']))).business).toEqual(['datos']);
  });
});

describe('profileViewFromParam', () => {
  const admin = profileMenu(() => true);
  const sellerMenu = profileMenu(has(seller));

  it('is closed without the parameter and the list for "1"', () => {
    expect(profileViewFromParam(null, admin)).toBeNull();
    expect(profileViewFromParam('1', admin)).toBe('list');
  });

  it('opens a panel the person can use', () => {
    expect(profileViewFromParam('negocio', admin)).toBe('negocio');
    expect(profileViewFromParam('acerca', sellerMenu)).toBe('acerca');
  });

  it('falls back to the list for a panel the person cannot use or an unknown one', () => {
    expect(profileViewFromParam('usuarios', sellerMenu)).toBe('list');
    expect(profileViewFromParam('guias', admin)).toBe('list');
    expect(profileViewFromParam('xyz', admin)).toBe('list');
  });
});
