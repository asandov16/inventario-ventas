import { expect, test } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// F8-T10: the preview server sends the same headers as Cloudflare Pages (dist/_headers).
// Every action below runs under the Content-Security-Policy; any blocked script, style,
// image or connection is recorded by the page and fails the test.

const SECTIONS = ['Vender', 'Historial', 'Por cobrar', 'Inventario', 'Perfil', 'Inicio'];

test('security headers are sent and nothing breaks under the CSP', async ({ page }) => {
  await page.addInitScript(() => {
    const store = window as unknown as { cspViolations: string[] };
    store.cspViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      store.cspViolations.push(
        `${event.violatedDirective} ${event.blockedURI} at ${event.sourceFile}:${String(event.lineNumber)}`,
      );
    });
  });
  await skipSwipeHint(page);

  const response = await page.goto('/');
  const headers = response?.headers() ?? {};
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['content-security-policy']).toMatch(
    /connect-src 'self' https?:\/\/\S+ wss?:\/\/\S+/,
  );
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');

  // Sign-in, every section, Realtime and the Excel download all work under the policy.
  await signInAndWait(page, USERS.admin);
  for (const section of SECTIONS) {
    await tab(page, section).click();
    await expect(page.getByRole('region', { name: section })).toBeVisible();
  }
  await tab(page, 'Perfil').click();
  const profile = page.getByRole('region', { name: 'Perfil' });
  await profile.getByRole('tab', { name: 'Datos' }).click();
  const download = page.waitForEvent('download');
  await profile.getByRole('button', { name: 'Descargar respaldo' }).click();
  await download;

  const violations = await page.evaluate(
    () => (window as unknown as { cspViolations: string[] }).cspViolations,
  );
  expect(violations).toEqual([]);
});
