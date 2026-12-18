import { expect, test, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Guides (ADR-047): the first-time banner, the welcome tour and the "¿Cómo se hace?"
// list, filtered by what the person can do. Practice mode is in guides-practice.spec.ts.

async function onlySkipSwipeHint(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('swipe-hint-seen', '1');
  });
}

test('the first time, a banner offers the tour once; "Ahora no" hides it for good', async ({
  page,
}) => {
  await onlySkipSwipeHint(page);
  await signInAndWait(page, USERS.admin);
  const banner = page.getByRole('region', { name: '¿Primera vez en la app?' });
  await expect(banner).toBeVisible();
  await banner.getByRole('button', { name: 'Ahora no' }).click();
  await expect(banner).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();
  await expect(banner).toHaveCount(0);
});

test('the welcome tour walks through every section and ends on the ? button', async ({ page }) => {
  await onlySkipSwipeHint(page);
  await signInAndWait(page, USERS.admin);
  await page
    .getByRole('region', { name: '¿Primera vez en la app?' })
    .getByRole('button', { name: 'Ver recorrido' })
    .click();

  const guide = page.getByRole('dialog', { name: 'Guía: Recorrido de la app' });
  await expect(guide.getByText('Paso 1 de 8')).toBeVisible();
  await guide.getByRole('button', { name: 'Siguiente' }).click();
  await expect(guide.getByText('Paso 2 de 8')).toBeVisible();
  await expect(guide.getByRole('heading', { name: 'Inicio' })).toBeVisible();
  await guide.getByRole('button', { name: 'Atrás' }).click();
  await expect(guide.getByText('Paso 1 de 8')).toBeVisible();

  for (let step = 2; step <= 8; step += 1) {
    await guide.getByRole('button', { name: 'Siguiente' }).click();
    await expect(guide.getByText(`Paso ${String(step)} de 8`)).toBeVisible();
  }
  await expect(guide.getByRole('heading', { name: 'Cambiar de sección' })).toBeVisible();
  await guide.getByRole('button', { name: 'Listo' }).click();
  await expect(guide).toHaveCount(0);
  // Accepting the tour also retires the banner.
  await expect(page.getByRole('region', { name: '¿Primera vez en la app?' })).toHaveCount(0);
});

test('a seller opens a guide from ?; it moves to the right section and can be left', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.seller);
  await page.getByRole('button', { name: 'Guías: ¿cómo se hace?' }).click();

  const sheet = page.getByRole('dialog', { name: '¿Cómo se hace?' });
  await expect(sheet.getByRole('button', { name: /Vender de contado/ })).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Agregar stock/ })).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /Anular una venta/ })).toHaveCount(0);
  await sheet.getByRole('button', { name: /Registrar un abono/ }).click();

  const guide = page.getByRole('dialog', { name: 'Guía: Registrar un abono' });
  await expect(guide.getByRole('heading', { name: 'Ve a Por cobrar' })).toBeVisible();
  await expect(sheet).toHaveCount(0);
  // A tap step: it waits for the highlighted tab, not for Siguiente.
  await expect(guide.getByText('👆 Toca lo resaltado')).toBeVisible();
  await expect(guide.getByRole('button', { name: 'Siguiente' })).toHaveCount(0);
  await tab(page, 'Por cobrar').click();
  await expect(page).toHaveURL(/\/por-cobrar$/);
  await expect(guide.getByRole('heading', { name: 'Abre la cuenta' })).toBeVisible();

  // Leaving puts the person back where they started (Inicio) and says so.
  await guide.getByRole('button', { name: 'Salir' }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByText('Fin de la práctica. Todo quedó como estaba.')).toBeVisible();
  await expect(tab(page, 'Inicio')).toHaveAttribute('aria-current', 'page');
});
