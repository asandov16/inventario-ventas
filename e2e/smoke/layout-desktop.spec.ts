import { expect, test, type Locator, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// The computer layout from 900 px (ADR-049, RF-RSP-02/03): measured from where the real
// elements are, not from class names.

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('element has no box');
  return found;
}

/** How many columns a list of elements fills: how many share the first one's row. */
async function columns(items: Locator): Promise<number> {
  const count = await items.count();
  const tops: number[] = [];
  for (let index = 0; index < count; index += 1) tops.push((await box(items.nth(index))).y);
  const first = tops[0] ?? 0;
  return tops.filter((top) => Math.abs(top - first) < 2).length;
}

/** Nothing wider than the window, in the page or in the section on screen (RF-RSP-03). */
async function overflow(page: Page, section: string) {
  return page.evaluate((name) => {
    const panel = document.querySelector<HTMLElement>(`section[aria-label="${name}"]`);
    return {
      page: document.documentElement.scrollWidth - window.innerWidth,
      panel: panel ? panel.scrollWidth - panel.clientWidth : 0,
    };
  }, section);
}

test.describe('Computer (1 280 px)', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test.beforeEach(async ({ page }) => {
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
  });

  test('the bar sits in the header and each section uses the width', async ({ page }) => {
    // The section bar is inside the header row.
    const header = await box(page.getByRole('banner'));
    const bar = await box(page.getByRole('navigation', { name: 'Secciones' }));
    expect(bar.y).toBeGreaterThanOrEqual(header.y - 1);
    expect(bar.y + bar.height).toBeLessThanOrEqual(header.y + header.height + 1);

    // Inicio: three cards side by side under the main card.
    const inicio = page.getByRole('region', { name: 'Inicio' });
    await expect(inicio.getByRole('region', { name: 'Por categoría' })).toBeVisible();
    const cards = inicio.locator(
      'section[aria-label="Necesita atención"], section[aria-label="¿Cómo pagan?"], section[aria-label="Por categoría"]',
    );
    expect(await columns(cards)).toBe(3);
    expect(await overflow(page, 'Inicio')).toEqual({ page: 0, panel: 0 });

    // Vender: the catalog in four columns; the Cobrar bar at the bottom right.
    await tab(page, 'Vender').click();
    const sell = page.getByRole('region', { name: 'Vender' });
    const products = sell.getByRole('button', { name: /^Agregar / });
    await expect(products.first()).toBeVisible();
    expect(await columns(products)).toBe(4);
    await sell.getByRole('button', { name: 'Agregar Aretes argolla dorada' }).click();
    const cartBar = await box(sell.getByRole('button', { name: /^Cobrar · / }));
    expect(cartBar.x + cartBar.width).toBeGreaterThan(1280 - 80);
    expect(await overflow(page, 'Vender')).toEqual({ page: 0, panel: 0 });

    // Por cobrar: the accounts in two columns.
    await tab(page, 'Por cobrar').click();
    const accounts = page
      .getByRole('region', { name: 'Por cobrar' })
      .getByRole('button', { name: /^Cuenta de / });
    await expect(accounts.first()).toBeVisible();
    expect(await columns(accounts)).toBe(2);
    expect(await overflow(page, 'Por cobrar')).toEqual({ page: 0, panel: 0 });

    // A sheet opens as a 480 px panel on the right, full height.
    await accounts.first().click();
    // Measured once it has slid in.
    const sheet = page.getByRole('dialog', { name: /^Venta #\d+$/ });
    await expect
      .poll(async () => {
        const panel = await box(sheet);
        return [panel.width, panel.x + panel.width, panel.height].map(Math.round);
      })
      .toEqual([480, 1280, 800]);
  });
});

test.describe('Wide screen (1 440 px)', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test('nothing sticks out in any section', async ({ page }) => {
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
    for (const section of ['Inicio', 'Vender', 'Historial', 'Por cobrar', 'Inventario']) {
      await tab(page, section).click();
      await expect(page.getByRole('region', { name: section })).toBeVisible();
      expect(await overflow(page, section), section).toEqual({ page: 0, panel: 0 });
    }
  });
});
