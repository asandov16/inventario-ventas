import { expect, test, type Page } from '@playwright/test';

// Interface v2 components on the /muestra sample page (Stage 6 PR 1, F11-T02, ADR-048).
// The page exists only in development and in the E2E build (VITE_SHOWCASE).

async function audit(page: Page) {
  return page.evaluate(() => {
    const problems: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      problems.push(
        `page is ${String(document.documentElement.scrollWidth)} px wide in ${String(window.innerWidth)} px`,
      );
    }
    for (const element of document.querySelectorAll('button, [role="tab"], a[href]')) {
      const box = element.getBoundingClientRect();
      if (box.width === 0) continue;
      if (box.height < 44 || box.width < 44) {
        problems.push(
          `"${element.textContent.trim()}" is ${String(Math.round(box.width))}×${String(Math.round(box.height))}`,
        );
      }
    }
    return problems;
  });
}

test('the sample page shows every component and nothing is too small or too wide (360 px)', async ({
  page,
}) => {
  await page.goto('/muestra');
  await expect(page.getByRole('heading', { name: /Muestra de componentes/ })).toBeVisible();
  // It renders without signing in: there is no sign-in form.
  await expect(page.getByLabel('Correo')).toHaveCount(0);

  for (const name of [
    'Botones',
    'Selectores y chips',
    'Tarjetas',
    'Íconos',
    'Pasos de un formulario',
    'Gráficos',
  ]) {
    await expect(page.getByRole('heading', { name, level: 2 })).toBeVisible();
  }
  await expect(page.getByRole('region', { name: 'Vendido en 7 días' })).toContainText('₡184 500');
  await expect(page.getByRole('img', { name: 'Las ventas suben durante la semana' })).toBeVisible();
  await expect(page.getByRole('img', { name: '9 ventas de contado y 3 a pagos' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Listo ¿Quién compra? Obligatorio en toda venta' }),
  ).toBeVisible();

  // The active option of a switch and of the chips is announced.
  await page.getByRole('tab', { name: 'Hoy' }).click();
  await expect(page.getByRole('tab', { name: 'Hoy' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Perfumes' }).click();
  await expect(page.getByRole('button', { name: 'Perfumes' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  expect(await audit(page)).toEqual([]);
});

test('the desktop width lays the cards side by side without overflowing (1 280 px)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/muestra');
  await page.getByRole('tab', { name: 'Computadora' }).click();
  const hero = page.getByRole('region', { name: 'Vendido en 7 días' });
  const tile = page.getByText('Cobrado', { exact: true });
  const heroBox = await hero.boundingBox();
  const tileBox = await tile.boundingBox();
  expect(heroBox && tileBox && tileBox.x > heroBox.x + heroBox.width - 1).toBe(true);
  expect(await audit(page)).toEqual([]);
});
