import { expect, test } from '@playwright/test';

import { openProfile, signIn, signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

const SECTIONS = [
  { label: 'Inicio', path: '/' },
  { label: 'Vender', path: '/vender' },
  { label: 'Historial', path: '/historial' },
  { label: 'Por cobrar', path: '/por-cobrar' },
  { label: 'Inventario', path: '/inventario' },
] as const;

test.describe('app shell (F3)', () => {
  test.beforeEach(async ({ page }) => {
    await skipSwipeHint(page);
  });

  test('admin signs in, visits the five sections and signs out', async ({ page }) => {
    await signInAndWait(page, USERS.admin);
    await expect(page.getByRole('heading', { level: 1, name: 'Mi Negocio' })).toBeVisible();
    // Five sections (Interface v2, ADR-044): Perfil is not a tab any more.
    await expect(
      page.getByRole('navigation', { name: 'Secciones' }).getByRole('button'),
    ).toHaveCount(5);

    for (const section of SECTIONS) {
      await tab(page, section.label).click();
      await expect(page).toHaveURL(section.path);
      await expect(tab(page, section.label)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('header')).toContainText(section.label);
    }

    // Swiping (scrolling the track) changes the route too.
    await page.locator('main').evaluate((track) => {
      track.scrollTo({ left: track.clientWidth * 2, behavior: 'instant' });
    });
    await expect(page).toHaveURL('/historial');

    // Sign out (last in the Perfil sheet) asks first, then returns to the sign-in screen.
    const profile = await openProfile(page);
    await profile.getByRole('button', { name: 'Cerrar sesión' }).click();
    const dialog = page.getByRole('alertdialog', { name: '¿Cerrar sesión?' });
    await dialog.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
  });

  test('the avatar opens Perfil over the section; back returns step by step', async ({ page }) => {
    await signInAndWait(page, USERS.admin);
    await tab(page, 'Inventario').click();
    const about = await openProfile(page, 'Acerca de la app');
    await expect(page).toHaveURL('/inventario?perfil=acerca');

    // Back: from the panel to the list, then out of Perfil, still in Inventario.
    await page.goBack();
    await expect(about).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Perfil' })).toBeVisible();
    await expect(page).toHaveURL('/inventario?perfil=1');
    await page.goBack();
    await expect(page.getByRole('dialog', { name: 'Perfil' })).toBeHidden();
    await expect(page).toHaveURL('/inventario');

    // The panel's own Atrás also returns to the list; Escape (or Cerrar) closes Perfil.
    await openProfile(page, 'Usuarios');
    await page.getByRole('button', { name: 'Atrás' }).click();
    await expect(page.getByRole('dialog', { name: 'Perfil' })).toBeVisible();
    await page
      .getByRole('dialog', { name: 'Perfil' })
      .getByRole('button', { name: 'Abrir Usuarios' })
      .click();
    await expect(page.getByRole('dialog', { name: 'Usuarios' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL('/inventario');
  });

  test('an old /perfil address opens Inicio with the Perfil sheet', async ({ page }) => {
    await signInAndWait(page, USERS.admin);
    await page.goto('/perfil');
    await expect(page).toHaveURL('/?perfil=1');
    await expect(page.getByRole('dialog', { name: 'Perfil' })).toBeVisible();
    await expect(tab(page, 'Inicio')).toHaveAttribute('aria-current', 'page');
  });

  test('the seller does not see cost data; the admin does', async ({ page }) => {
    await signInAndWait(page, USERS.seller);
    const inicio = page.getByRole('region', { name: 'Inicio' });
    await expect(inicio.getByText('Venta promedio')).toBeVisible();
    await expect(inicio.getByText('Ganancia', { exact: true })).toHaveCount(0);

    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.context().clearCookies();
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
    await expect(
      page.getByRole('region', { name: 'Inicio' }).getByText('Ganancia', { exact: true }),
    ).toBeVisible();
  });

  test('a wrong password says so plainly', async ({ page }) => {
    await signIn(page, USERS.admin, 'not-the-password');
    await expect(page.getByRole('alert')).toContainText('Usuario o clave incorrectos.');
  });

  test('an empty email is pointed out on the field', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByText('Escribe tu correo.')).toBeVisible();
    await expect(page.getByLabel('Correo')).toBeFocused();
  });
});

test('first visit on a phone shows the swipe hint once', async ({ page }) => {
  await signInAndWait(page, USERS.admin);
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entendido' })).toHaveCount(0);
});

test.describe('Floating bar (Interface v2, 360 px)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('the bar never covers the last row of a list', async ({ page }) => {
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
    await tab(page, 'Historial').click();
    const history = page.getByRole('region', { name: 'Historial' });
    await expect(history.getByRole('button', { name: /^Venta #\d+ a / }).first()).toBeVisible();
    // Scroll the section to its end, then compare the last sale with the top of the bar.
    await history.evaluate((section) => {
      section.closest('[class*="panel"]')?.scrollTo({ top: 1e6, behavior: 'instant' });
    });
    const last = history.getByRole('button', { name: /^Venta #\d+ a / }).last();
    const lastBox = await last.boundingBox();
    const barBox = await page.getByRole('navigation', { name: 'Secciones' }).boundingBox();
    expect(lastBox && barBox).toBeTruthy();
    if (lastBox && barBox) expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(barBox.y);
  });
});
