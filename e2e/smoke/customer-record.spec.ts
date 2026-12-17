import { expect, test } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Customer record (Stage 4 plan PR 5). Seed customers, read only:
// - Danae Zeledón: one installment sale 40 days ago, first installment overdue and unpaid.
// - Tamara Odio: one cash sale today, 2 × Aretes argolla dorada.

test('a seller finds a customer in Historial → Clientes and opens their record', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.seller);
  await tab(page, 'Historial').click();
  const history = page.getByRole('region', { name: 'Historial' });

  await history.getByRole('tab', { name: 'Clientes' }).click();
  await expect(history.getByRole('heading', { name: 'Clientes' })).toBeVisible();
  await history.getByRole('searchbox', { name: 'Buscar cliente' }).fill('danae');
  await history.getByRole('button', { name: 'Ver la ficha de Danae Zeledón' }).click();

  const record = page.getByRole('dialog', { name: 'Danae Zeledón' });
  await expect(record.getByText('📱 1230-0003')).toBeVisible();
  await expect(record.getByText('0 de contado · 1 a pagos')).toBeVisible();
  await expect(record.getByText('Pagó a tiempo')).toBeVisible();
  await expect(record.getByText('0 de 1', { exact: true })).toBeVisible();
  await expect(record.getByText(/^vencido ₡/)).toBeVisible();
  // No costs or profit anywhere in the record.
  await expect(record.getByText(/costo|ganancia/i)).toHaveCount(0);

  // A recent purchase opens the sale sheet.
  await record.getByRole('button', { name: /^Ver la venta #\d+$/ }).click();
  await expect(page.getByRole('dialog', { name: /^Venta #/ })).toBeVisible();
  await expect(record).toHaveCount(0);
});

test('the record opens from a sale and shows what the customer buys', async ({ page }) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.admin);
  await tab(page, 'Historial').click();
  const history = page.getByRole('region', { name: 'Historial' });
  await history.getByRole('button', { name: /^Venta #\d+ a Tamara Odio$/ }).click();

  const sale = page.getByRole('dialog', { name: /^Venta #/ });
  await sale.getByRole('button', { name: 'Ver ficha de Tamara Odio' }).click();

  const record = page.getByRole('dialog', { name: 'Tamara Odio' });
  await expect(record.getByText('1 de contado · 0 a pagos')).toBeVisible();
  await expect(record.getByRole('heading', { name: 'Lo que más compra' })).toBeVisible();
  await expect(record.getByText('Aretes argolla dorada')).toBeVisible();
  await expect(record.getByText('2 unidades')).toBeVisible();
  await expect(record.getByText('sin cuotas vencidas')).toBeVisible();
  await expect(record.getByRole('button', { name: '✏️ Corregir datos del cliente' })).toBeVisible();

  // The phone's back closes it.
  await page.goBack();
  await expect(record).toHaveCount(0);
});
