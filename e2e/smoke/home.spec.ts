import { expect, test, type Page } from '@playwright/test';

import { registerCashSaleAs } from './db';
import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Seed (supabase/seed.sql): Danae Zeledón has an overdue installment; Pulsera tejida is sold
// out and Ámbar Nocturno is low. Seller: Bruno Arrieta. Admin: Ximena Ledezma.

function home(page: Page) {
  return page.getByRole('region', { name: 'Inicio' });
}

test.describe('Inicio as the dashboard (CU-12, CU-13, ADR-046)', () => {
  test.beforeEach(async ({ page }) => {
    await skipSwipeHint(page);
  });

  test('the Vendedor: 7 días by default, Venta promedio, alerts open the sale, latest activity', async ({
    page,
  }) => {
    await signInAndWait(page, USERS.seller);
    const inicio = home(page);
    await expect(
      inicio.getByRole('heading', { name: /^Buen(os días|as tardes|as noches), Bruno$/ }),
    ).toBeVisible();
    await expect(inicio.getByRole('tab', { name: '7 días' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const sold = inicio.getByRole('region', { name: 'Vendido · últimos 7 días' });
    await expect(sold).toBeVisible();
    await expect(sold).toContainText(/ventas?/);
    await expect(inicio.getByText('Venta promedio')).toBeVisible();
    await expect(inicio.getByText('Ganancia', { exact: true })).toHaveCount(0);
    await expect(inicio.getByText('Cobrado', { exact: true })).toBeVisible();

    // Red counters: an overdue account and stock alerts (RF-UX-04).
    await expect(tab(page, 'Por cobrar')).toContainText(/\d/);
    await expect(tab(page, 'Inventario')).toContainText(/\d/);

    // Charts of the period (RF-DSH-06, 07).
    await expect(inicio.getByRole('region', { name: '¿Cómo pagan?' })).toBeVisible();
    await expect(inicio.getByRole('region', { name: 'Por categoría' })).toBeVisible();
    await expect(inicio.getByRole('region', { name: 'Lo que más se vende' })).toBeVisible();

    // Lo último que pasó: sentences, read only (RF-DSH-08, 09).
    // Earlier specs add entries, so this checks the shape, not one entry.
    const latest = inicio.getByRole('region', { name: 'Lo último que pasó' });
    await expect(latest.getByRole('listitem').first()).toBeVisible();
    expect(await latest.getByRole('listitem').count()).toBeLessThanOrEqual(6);
    await expect(latest.getByRole('button')).toHaveCount(0);

    // Necesita atención: urgent first; an overdue account opens its sale right here.
    const attention = inicio.getByRole('region', { name: 'Necesita atención' });
    await expect(attention.getByText(/^Danae Zeledón tiene ₡10.000 vencido$/)).toBeVisible();
    await attention.getByText(/^Danae Zeledón tiene/).click();
    await expect(page).toHaveURL(/^[^?]*\/\?venta=/);
    const sale = page.getByRole('dialog', { name: /^Venta #\d+$/ });
    await expect(sale.getByRole('button', { name: 'Ver ficha de Danae Zeledón' })).toBeVisible();
    await expect(sale.getByText('Le falta pagar')).toBeVisible();
  });

  test('the Administrador: Ganancia, and the period changes everything and is remembered', async ({
    page,
  }) => {
    await signInAndWait(page, USERS.admin);
    const inicio = home(page);
    await expect(inicio.getByText('Ganancia', { exact: true })).toBeVisible();
    await expect(inicio.getByText(/ % de margen$/)).toBeVisible();

    await inicio.getByRole('tab', { name: 'Hoy' }).click();
    await expect(inicio.getByRole('region', { name: 'Vendido · hoy' })).toBeVisible();
    await expect(inicio.getByRole('region', { name: 'Vendido · hoy' })).toContainText(
      /ayer a esta hora/,
    );

    // Remembered on this phone for this person.
    await page.reload();
    await expect(home(page).getByRole('tab', { name: 'Hoy' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await home(page).getByRole('tab', { name: '30 días' }).click();
    await expect(
      home(page).getByRole('region', { name: 'Vendido · últimos 30 días' }),
    ).toBeVisible();
  });

  test('a period with no sales shows ₡0 and one message instead of the charts', async ({
    page,
  }) => {
    // The seed has sales in every period, so the answer is stubbed for this check only.
    await page.route('**/rest/v1/rpc/get_analytics', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          days: 7,
          sold: 0,
          sales_count: 0,
          sold_previous: 0,
          sales_count_previous: 0,
          average_sale: 0,
          collected: 0,
          payments_count: 0,
          gross_profit: null,
          margin_pct: null,
          daily: [],
          hourly: null,
          mix: { cash: 0, installments: 0, cash_count: 0, installments_count: 0 },
          top_products: [],
          by_category: [],
        }),
      }),
    );
    await signInAndWait(page, USERS.seller);
    const inicio = home(page);
    const sold = inicio.getByRole('region', { name: 'Vendido · últimos 7 días' });
    await expect(sold).toContainText('₡0');
    await expect(sold).toContainText('sin ventas los 7 días anteriores para comparar');
    await expect(inicio.getByText('No hay ventas en este periodo')).toBeVisible();
    await expect(inicio.getByRole('region', { name: '¿Cómo pagan?' })).toHaveCount(0);
  });
});

test('a sale on another phone shows on Inicio in under 3 seconds (RNF-04, F7-T06)', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.admin);
  const latest = home(page).getByRole('region', { name: 'Lo último que pasó' });
  await expect(latest.getByRole('listitem').first()).toBeVisible();
  // Give the Realtime channel a moment to subscribe before the other phone sells.
  await page.waitForTimeout(1500);

  const folio = await registerCashSaleAs(USERS.seller, 'BIS-004', '+50612300009');
  await expect(latest.getByText(`Venta #${String(folio)} a Ruth Alfaro`)).toBeVisible({
    timeout: 3_000,
  });
});
