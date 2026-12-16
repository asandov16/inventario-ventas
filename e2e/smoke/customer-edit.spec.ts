import { expect, test, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Editing a customer from a sale (plan D4, phone-test finding). Fiorella Cascante
// (seed, 1230-0005, installment sale) is used by no other spec; the test puts her
// phone back at the end so later specs see the seed as it was.
const CUSTOMER = 'Fiorella Cascante';

function toast(page: Page) {
  return page.locator('[role="status"][aria-live="polite"]');
}

async function openHerSale(page: Page) {
  await tab(page, 'Historial').click();
  const history = page.getByRole('region', { name: 'Historial' });
  await history.getByRole('button', { name: new RegExp(`^Venta #\\d+ a ${CUSTOMER}$`) }).click();
  return page.getByRole('dialog', { name: /^Venta #/ });
}

test('a seller corrects a phone typo from the sale; a taken phone says whose it is', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.seller);
  let sheet = await openHerSale(page);
  await expect(sheet.getByText('📱 1230-0005')).toBeVisible();

  await sheet.getByRole('button', { name: '✏️ Editar cliente' }).click();
  const form = sheet.getByRole('form', { name: 'Editar cliente' });
  const save = form.getByRole('button', { name: 'Guardar cambios' });
  await expect(save).toBeDisabled();

  // Another customer's phone: refused, and the form says whose it is.
  await form.getByLabel('Teléfono (8 números)').fill('12300001');
  await save.click();
  await expect(
    form.getByText('Ese teléfono ya es de Tamara Odio (1230-0001). Revisa el número.'),
  ).toBeVisible();

  // The typo fixed: the sale shows the new phone right away.
  await form.getByLabel('Teléfono (8 números)').fill('12300095');
  await save.click();
  await expect(toast(page)).toContainText(`Cliente actualizado · ${CUSTOMER} · 1230-0095`);
  await expect(sheet.getByText('📱 1230-0095')).toBeVisible();
  await expect(form).toHaveCount(0);

  // Inicio says who changed what, without the number.
  await page.keyboard.press('Escape');
  await tab(page, 'Inicio').click();
  await expect(
    page
      .getByRole('region', { name: 'Inicio' })
      .getByText(`Datos de ${CUSTOMER} corregidos: teléfono`),
  ).toBeVisible();

  // Put the seed back.
  sheet = await openHerSale(page);
  await sheet.getByRole('button', { name: '✏️ Editar cliente' }).click();
  await sheet.getByLabel('Teléfono (8 números)').fill('12300005');
  await sheet.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(sheet.getByText('📱 1230-0005')).toBeVisible();
});
