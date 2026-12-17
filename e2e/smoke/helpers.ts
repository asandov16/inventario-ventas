import { expect, type Page } from '@playwright/test';

/**
 * Local seed users (supabase/seed.sql, ADR-033). The password is public by
 * design and only exists in the local and CI databases, never in staging.
 */
export const USERS = {
  admin: 'admin@test.local',
  seller: 'vendedor@test.local',
} as const;
const LOCAL_PASSWORD = 'devpassword-local';

/** Skips the first-time swipe hint so it does not cover the screen. */
export async function skipSwipeHint(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('swipe-hint-seen', '1');
    // The first-time offer of the welcome tour (guides.spec.ts covers it).
    localStorage.setItem('guides-welcome-seen', '1');
  });
}

export async function signIn(page: Page, email: string, password = LOCAL_PASSWORD) {
  await page.goto('/');
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

export async function signInAndWait(page: Page, email: string) {
  await signIn(page, email);
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();
}

export function tab(page: Page, label: string) {
  return page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: label });
}

/** Perfil panels (Interface v2, ADR-044): each one is a row of the Perfil sheet. */
export type ProfilePanel =
  | 'Lo que puedo hacer'
  | 'Cambiar contraseña'
  | 'Uso de los datos'
  | 'Negocio'
  | 'Datos'
  | 'Usuarios'
  | 'Acerca de la app';

/**
 * Opens Perfil from the avatar and, if asked, one of its panels. Returns the sheet (its
 * accessible name is the panel's title, or "Perfil" for the list).
 */
export async function openProfile(page: Page, panel?: ProfilePanel) {
  await page.getByRole('button', { name: 'Abrir perfil' }).click();
  const sheet = page.getByRole('dialog', { name: 'Perfil' });
  await expect(sheet).toBeVisible();
  if (!panel) return sheet;
  await sheet.getByRole('button', { name: `Abrir ${panel}` }).click();
  const panelSheet = page.getByRole('dialog', { name: panel });
  await expect(panelSheet).toBeVisible();
  return panelSheet;
}
