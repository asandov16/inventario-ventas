/**
 * The rows of the Perfil sheet (Interface v2, RF-NAV-03, ADR-044). Each row opens its own
 * panel as ?perfil=<view>; the business rows appear only with their permission (the
 * database checks every permission again).
 */
export type ProfileView =
  'permisos' | 'contrasena' | 'privacidad' | 'guias' | 'negocio' | 'datos' | 'usuarios' | 'acerca';

/** The panels that render inside the Perfil sheet (Guías opens its own sheet instead). */
export const PANEL_VIEWS: readonly ProfileView[] = [
  'permisos',
  'contrasena',
  'privacidad',
  'negocio',
  'datos',
  'usuarios',
  'acerca',
];

export interface ProfileMenu {
  account: ProfileView[];
  business: ProfileView[];
}

export function profileMenu(hasPermission: (code: string) => boolean): ProfileMenu {
  const business: ProfileView[] = [];
  if (hasPermission('business.configure')) business.push('negocio');
  if (hasPermission('data.export') || hasPermission('legacy_balances.import')) {
    business.push('datos');
  }
  if (hasPermission('users.admin')) business.push('usuarios');
  return { account: ['permisos', 'contrasena', 'privacidad', 'guias'], business };
}

/** What ?perfil=<value> shows: the list for "1" or anything unknown, else that panel. */
export function profileViewFromParam(
  value: string | null,
  menu: ProfileMenu,
): ProfileView | 'list' | null {
  if (value === null) return null;
  const allowed = new Set<ProfileView>([...menu.account, ...menu.business, 'acerca']);
  return PANEL_VIEWS.includes(value as ProfileView) && allowed.has(value as ProfileView)
    ? (value as ProfileView)
    : 'list';
}
