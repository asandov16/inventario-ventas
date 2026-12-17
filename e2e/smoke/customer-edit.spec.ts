import { expect, test, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Editing a customer from their record, reached from a sale (plan D4, ADR-045). Fiorella Cascante
// (seed, 1230-0005, installment sale) is used by no other spec; the test puts her
// phone back at the end so later specs see the seed as it was.
const CUSTOMER = 'Fiorella Cascante';

function toast(page: Page) {
  return page.locator('[role="status"][aria-live="polite"]');
}

async function openHerRecord(page: Page) {
  const sale = await openHerSale(page);
  await sale.getByRole('button', { name: `Ver ficha de ${CUSTOMER}` }).click();
  return page.getByRole('dialog', { name: CUSTOMER });
}

async function openHerSale(page: Page) {
  await tab(page, 'Historial').click();
  const history = page.getByRole('region', { name: 'Historial' });
  await history.getByRole('button', { name: new RegExp(`^Venta #\\d+ a ${CUSTOMER}$`) }).click();
  return page.getByRole('dialog', { name: /^Venta #/ });
}

test('a seller corrects a phone typo from the record; a taken phone says whose it is', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.seller);
  // The sale itself has no edit button any more: corrections live in the record.
  const sale = await openHerSale(page);
  await expect(sale.getByText(/^1230-0005 · ver ficha$/)).toBeVisible();
  await expect(sale.getByRole('button', { name: /Editar cliente|Corregir datos/ })).toHaveCount(0);
  await page.keyboard.press('Escape');

  let record = await openHerRecord(page);
  await expect(record.getByText('📱 1230-0005')).toBeVisible();
  await record.getByRole('button', { name: '✏️ Corregir datos del cliente' }).click();
  const form = record.getByRole('form', { name: 'Editar cliente' });
  const save = form.getByRole('button', { name: 'Guardar cambios' });
  await expect(save).toBeDisabled();

  // Another customer's phone: refused, and the form says whose it is.
  await form.getByLabel('Teléfono (8 números)').fill('12300001');
  await save.click();
  await expect(
    form.getByText('Ese teléfono ya es de Tamara Odio (1230-0001). Revisa el número.'),
  ).toBeVisible();

  // The typo fixed: the record shows the new phone right away, and so does the sale.
  await form.getByLabel('Teléfono (8 números)').fill('12300095');
  await save.click();
  await expect(toast(page)).toContainText(`Cliente actualizado · ${CUSTOMER} · 1230-0095`);
  await expect(record.getByText('📱 1230-0095')).toBeVisible();
  await expect(form).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect((await openHerSale(page)).getByText(/^1230-0095 · ver ficha$/)).toBeVisible();
  await page.keyboard.press('Escape');

  // Inicio says who changed what, without the number.
  await tab(page, 'Inicio').click();
  await expect(
    page
      .getByRole('region', { name: 'Inicio' })
      .getByText(`Datos de ${CUSTOMER} corregidos: teléfono`),
  ).toBeVisible();

  // Put the seed back.
  record = await openHerRecord(page);
  await record.getByRole('button', { name: '✏️ Corregir datos del cliente' }).click();
  await record.getByLabel('Teléfono (8 números)').fill('12300005');
  await record.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(record.getByText('📱 1230-0005')).toBeVisible();
});
