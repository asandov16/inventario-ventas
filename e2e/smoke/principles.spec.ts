import { expect, test, type Locator, type Page } from '@playwright/test';

import { openProfile, signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Review of every screen against the Stage 6 principles (F11-T15, plan §2, RF-UX-06/07):
// nothing sticks out, every tappable element is at least 44 × 44 px, and every status
// says a word (never only a color). Runs at 360 px and 1 440 px.

const SECTIONS = ['Inicio', 'Vender', 'Historial', 'Por cobrar', 'Inventario'] as const;

/** What breaks a principle inside `scope` (the visible section or an open sheet). */
async function audit(page: Page, scope: Locator): Promise<string[]> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  const problems = overflow > 1 ? [`the page is ${String(overflow)} px too wide`] : [];
  problems.push(
    ...(await scope.evaluate((root) => {
      const found: string[] = [];
      const name = (element: Element) =>
        (element.getAttribute('aria-label') ?? element.textContent).trim().slice(0, 40);
      if (root.scrollWidth - root.clientWidth > 1) {
        found.push(`"${name(root)}" scrolls sideways`);
      }
      for (const element of root.querySelectorAll(
        'button, [role="tab"], a[href], [role="radio"]',
      )) {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        if (box.width < 43.5 || box.height < 43.5) {
          found.push(
            `"${name(element)}" is ${String(Math.round(box.width))}×${String(Math.round(box.height))}`,
          );
        }
      }
      // A status is a badge: it must carry a word, not only a color.
      for (const badge of root.querySelectorAll('[class*="badge"]')) {
        const box = badge.getBoundingClientRect();
        if (box.width > 0 && badge.textContent.trim() === '') found.push('a badge without a word');
      }
      return found;
    })),
  );
  return problems;
}

async function auditEverything(page: Page) {
  const problems: string[] = [];
  const check = async (label: string, scope: Locator) => {
    for (const problem of await audit(page, scope)) problems.push(`${label}: ${problem}`);
  };

  for (const section of SECTIONS) {
    await tab(page, section).click();
    const region = page.getByRole('region', { name: section });
    await expect(region).toBeVisible();
    await page.waitForLoadState('networkidle');
    await check(section, region);
  }
  await check('bar', page.getByRole('navigation', { name: 'Secciones' }));
  await check('header', page.getByRole('banner'));

  // The sheets: a sale with its account, a product, a customer record, Cobrar and Perfil.
  await tab(page, 'Por cobrar').click();
  await page
    .getByRole('region', { name: 'Por cobrar' })
    .getByRole('button', { name: /^Cuenta de Danae Zeledón/ })
    .click();
  const sale = page.getByRole('dialog', { name: /^Venta #\d+$/ });
  await expect(sale.getByText('Le falta pagar')).toBeVisible();
  await check('sale sheet', sale);
  await sale.getByRole('button', { name: 'Ver ficha de Danae Zeledón' }).click();
  const record = page.getByRole('dialog', { name: 'Danae Zeledón' });
  await expect(record).toBeVisible();
  await check('customer record', record);
  await page.keyboard.press('Escape');

  await tab(page, 'Inventario').click();
  await page
    .getByRole('region', { name: 'Inventario' })
    .getByRole('button', { name: /^Aretes argolla dorada:/ })
    .click();
  const product = page.getByRole('dialog', { name: 'Aretes argolla dorada' });
  await expect(product).toBeVisible();
  await check('product sheet', product);
  await page.keyboard.press('Escape');

  await tab(page, 'Vender').click();
  const sell = page.getByRole('region', { name: 'Vender' });
  await sell.getByRole('button', { name: 'Agregar Aretes argolla dorada' }).click();
  await check('Vender with a cart', sell);
  await sell.getByRole('button', { name: /^Cobrar · / }).click();
  const checkout = page.getByRole('dialog', { name: 'Cobrar' });
  await expect(checkout).toBeVisible();
  await check('Cobrar', checkout);
  await page.keyboard.press('Escape');
  await sell.getByRole('button', { name: 'Vaciar el carrito' }).click();

  const profile = await openProfile(page);
  await check('Perfil', profile);

  return problems;
}

test.describe('Principles on a phone (360 px)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('every screen and sheet: nothing sticks out, 44 px targets, statuses in words', async ({
    page,
  }) => {
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
    expect(await auditEverything(page)).toEqual([]);
  });
});

test.describe('Principles on a wide screen (1 440 px)', () => {
  test.use({ viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false });

  test('every screen and sheet: nothing sticks out, 44 px targets, statuses in words', async ({
    page,
  }) => {
    await skipSwipeHint(page);
    await signInAndWait(page, USERS.admin);
    expect(await auditEverything(page)).toEqual([]);
  });
});
