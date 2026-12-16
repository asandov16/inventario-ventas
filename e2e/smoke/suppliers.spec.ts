import { expect, test, type Page } from '@playwright/test';

import { signInAndWait, skipSwipeHint, tab, USERS } from './helpers';

// Suppliers (Stage 4, real inventory load): the list lives in Perfil → Negocio and each
// product can record its supplier. Runs late (alphabetical order) and only adds data
// no other spec looks at: a supplier and one product.
const SUPPLIER = 'Proveedor Prueba';
const PRODUCT = 'Crema Prueba Proveedor';

function toast(page: Page) {
  return page.locator('[role="status"][aria-live="polite"]');
}

test('an admin adds a supplier, creates a product with it and clears it', async ({ page }) => {
  await skipSwipeHint(page);
  await signInAndWait(page, USERS.admin);

  // Perfil → Negocio → Proveedores.
  await tab(page, 'Perfil').click();
  const profile = page.getByRole('region', { name: 'Perfil' });
  await profile.getByRole('tab', { name: 'Negocio' }).click();
  const suppliers = profile.getByRole('form', { name: 'Agregar proveedor' });
  await suppliers.getByLabel('Nombre').fill(SUPPLIER);
  await suppliers.getByRole('button', { name: 'Agregar proveedor' }).click();
  await expect(toast(page)).toContainText(`Proveedor agregado · ${SUPPLIER}`);

  // A new product with that supplier.
  await tab(page, 'Inventario').click();
  const inventory = page.getByRole('region', { name: 'Inventario' });
  await inventory.getByRole('tab', { name: '＋ Agregar stock' }).click();
  await inventory.getByRole('radio', { name: /Producto nuevo/ }).click();
  await inventory.getByLabel('Nombre del producto').fill(PRODUCT);
  await inventory.getByRole('radio', { name: 'Perfumes' }).click();
  await inventory.getByRole('radio', { name: SUPPLIER }).click();
  await inventory.getByLabel('Precio de venta').fill('9100');
  await inventory.getByLabel('Cantidad inicial').fill('2');
  await inventory.getByRole('button', { name: '✓ Guardar ingreso' }).click();
  await expect(toast(page)).toContainText(new RegExp(`Producto creado · ${PRODUCT}`));

  // The product sheet (an admin sees the edit form) has the supplier chosen.
  await inventory.getByRole('button', { name: 'Ver producto' }).click();
  const sheet = page.getByRole('dialog', { name: PRODUCT });
  await expect(sheet.getByRole('radio', { name: SUPPLIER })).toBeChecked();

  // Editing: "Sin proveedor" clears it, and the sheet reloads with no supplier.
  await sheet.getByRole('radio', { name: 'Sin proveedor' }).click();
  await sheet.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(toast(page)).toContainText('Cambios guardados');
  await expect(sheet.getByRole('radio', { name: 'Sin proveedor' })).toBeChecked();
  await expect(sheet.getByRole('radio', { name: SUPPLIER })).not.toBeChecked();
});
