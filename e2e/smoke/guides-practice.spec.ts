import { expect, test, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Interactive guides in practice mode (ADR-047, RF-GUI-01 to 09): the person does the
// real steps on the real screens, and nothing reaches the database.

/** Every RPC that writes: anything that is not a read (get_, search_, export_, ping). */
const READ_RPC = /^(get_|search_|export_|ping$)/;

function watchWrites(page: Page): string[] {
  const writes: string[] = [];
  page.on('request', (request) => {
    const match = /\/rest\/v1\/rpc\/([a-z_]+)/.exec(request.url());
    const name = match?.[1];
    if (name && !READ_RPC.test(name)) writes.push(name);
  });
  return writes;
}

async function openGuide(page: Page, name: RegExp) {
  await page.getByRole('button', { name: 'Guías: ¿cómo se hace?' }).click();
  await page.getByRole('dialog', { name: '¿Cómo se hace?' }).getByRole('button', { name }).click();
}

test('a full sale guide: real steps, blocked taps, the save refused and everything put back', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.admin);
  const writes = watchWrites(page);
  await openGuide(page, /Vender de contado/);
  const guide = page.getByRole('dialog', { name: 'Guía: Vender de contado' });
  await expect(guide.getByText('Práctica: no se guarda nada')).toBeVisible();

  // 1. Tap step: only the highlighted tab works; anything else shakes the card.
  await expect(guide.getByRole('heading', { name: 'Ve a Vender' })).toBeVisible();
  await tab(page, 'Historial').click();
  await expect(page).toHaveURL('/');
  await expect(guide.getByRole('heading', { name: 'Ve a Vender' })).toBeVisible();
  await tab(page, 'Vender').click();

  // 2–3. Add a product and open Cobrar, for real.
  const sell = page.getByRole('region', { name: 'Vender' });
  await expect(guide.getByRole('heading', { name: 'Elige un producto' })).toBeVisible();
  await sell.getByRole('button', { name: 'Agregar Aretes argolla dorada' }).click();
  await expect(guide.getByRole('heading', { name: 'Cobrar' })).toBeVisible();
  await sell.getByRole('button', { name: /^Cobrar · / }).click();

  // 4. Reach step: it moves on by itself once a customer is chosen.
  const sheet = page.getByRole('dialog', { name: 'Cobrar' });
  await expect(guide.getByRole('heading', { name: '¿Quién compra?' })).toBeVisible();
  await sheet.getByRole('searchbox', { name: 'Buscar cliente' }).fill('Tamara');
  await sheet.getByRole('button', { name: 'Elegir a Tamara Odio' }).click();
  await expect(guide.getByRole('heading', { name: '¿Cómo paga?' })).toBeVisible();

  // 5. Look step with the sheet allowed: choosing how they paid works.
  await sheet.getByRole('radio', { name: 'SINPE Móvil' }).click();
  await expect(sheet.getByRole('radio', { name: 'SINPE Móvil' })).toBeChecked();
  await guide.getByRole('button', { name: 'Siguiente' }).click();

  // 6. The save button does nothing and the card says why.
  await expect(guide.getByRole('heading', { name: 'Registrar venta' })).toBeVisible();
  await sheet.getByRole('button', { name: /^Registrar venta · / }).click();
  await expect(guide.getByText(/^Es una práctica: aquí no se guarda nada/)).toBeVisible();
  await expect(page.getByRole('dialog', { name: /^Venta #\d+$/ })).toHaveCount(0);

  // Finishing puts everything back: no cart, no sheet, back on Inicio.
  await guide.getByRole('button', { name: 'Listo' }).click();
  await expect(guide).toHaveCount(0);
  await expect(page.getByText('Fin de la práctica. Todo quedó como estaba.')).toBeVisible();
  await expect(tab(page, 'Inicio')).toHaveAttribute('aria-current', 'page');
  await expect(sheet).toHaveCount(0);
  await tab(page, 'Vender').click();
  await expect(sell.getByRole('button', { name: /^Cobrar · / })).toHaveCount(0);

  // Not a single write left the phone.
  expect(writes).toEqual([]);
});

test('a payment guide: the account opens for real, the payment is not saved, Escape leaves', async ({
  page,
}) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.seller);
  const writes = watchWrites(page);
  await openGuide(page, /Registrar un abono/);
  const guide = page.getByRole('dialog', { name: 'Guía: Registrar un abono' });

  await tab(page, 'Por cobrar').click();
  await expect(guide.getByRole('heading', { name: 'Abre la cuenta' })).toBeVisible();
  await page
    .getByRole('region', { name: 'Por cobrar' })
    .getByRole('button', { name: /^Cuenta de Danae Zeledón/ })
    .click();
  const sale = page.getByRole('dialog', { name: /^Venta #\d+$/ });
  await expect(guide.getByRole('heading', { name: '¿Cuánto pagó hoy?' })).toBeVisible();
  await sale.getByRole('button', { name: /^Todo / }).click();
  await guide.getByRole('button', { name: 'Siguiente' }).click();
  await guide.getByRole('button', { name: 'Siguiente' }).click();
  await expect(guide.getByRole('heading', { name: 'Guardar abono' })).toBeVisible();
  await sale.getByRole('button', { name: 'Guardar abono' }).click();
  await expect(guide.getByText(/^Es una práctica: aquí no se guarda nada/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(guide).toHaveCount(0);
  await expect(tab(page, 'Inicio')).toHaveAttribute('aria-current', 'page');
  expect(writes).toEqual([]);
});
