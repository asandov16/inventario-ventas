/* eslint-disable no-console -- this script talks to the person running it through the terminal */
/**
 * Loads products from a CSV into one Supabase project (runbook docs/runbooks/cargar-inventario.md).
 *
 *   node scripts/importar-productos.ts <archivo.csv>                      → checks the file only
 *   node scripts/importar-productos.ts <archivo.csv> --url … --clave … --correo …
 *                                                                          → dry run: what would change
 *   … --aplicar                                                            → loads, after a typed confirmation
 *
 * It signs in as an Administrador and writes only through the RPCs the app uses
 * (save_category, save_supplier, create_product), so every business rule and permission
 * still applies. Ids are derived from each product's name: running it again replays.
 * The password is asked for without echo and never stored. Nothing from the file is
 * written to disk or logs beyond this terminal.
 */
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';

import {
  canConfirmSimilar,
  catalogNeeds,
  type FileTotals,
  fileTotals,
  type ImportRow,
  normalizeName,
  parseImportFile,
} from './import-products/rows.ts';

const money = (value: number): string =>
  new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'CRC',
    maximumFractionDigits: 0,
  }).format(value);

const printTotals = (title: string, totals: FileTotals): void => {
  console.log(`\n${title}`);
  console.log(`  Productos: ${String(totals.products)}`);
  console.log(`  Unidades:  ${String(totals.units)}`);
  console.log(`  Valor a precio: ${money(totals.valueAtPriceColones)}`);
  console.log(`  Valor a costo:  ${money(totals.valueAtCostColones)}`);
};

// ── Terminal input ─────────────────────────────────────────────────────────────

/** Reads lines from stdin one at a time (works with a terminal or piped input). */
function lineReader(): {
  ask: (prompt: string, hidden?: boolean) => Promise<string>;
  close: () => void;
} {
  const isTerminal = process.stdin.isTTY;
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: isTerminal,
  });
  let muted = false;
  const output = rl as unknown as { _writeToOutput: (text: string) => void };
  const write = output._writeToOutput.bind(rl);
  output._writeToOutput = (text: string) => {
    if (!muted || text.includes('\n')) write(muted ? '\n' : text);
  };
  const queue: string[] = [];
  const waiting: ((line: string) => void)[] = [];
  rl.on('line', (line) => {
    const next = waiting.shift();
    if (next) next(line);
    else queue.push(line);
  });
  rl.on('close', () => {
    for (const next of waiting.splice(0)) next('');
  });
  return {
    ask: (prompt, hidden = false) => {
      process.stdout.write(prompt);
      muted = hidden && isTerminal;
      const queued = queue.shift();
      const answer =
        queued !== undefined
          ? Promise.resolve(queued)
          : new Promise<string>((resolve) => waiting.push(resolve));
      return answer.then((line) => {
        if (muted) process.stdout.write('\n');
        muted = false;
        if (!isTerminal && !hidden) process.stdout.write('\n');
        return line.trim();
      });
    },
    close: () => {
      rl.close();
    },
  };
}

// ── Supabase over HTTP (Auth + PostgREST), as the signed-in user ───────────────

type Outcome<T> = { ok: true; value: T } | { ok: false; code: string };

interface Api {
  rpc: <T>(name: string, args: Record<string, unknown>) => Promise<Outcome<T>>;
  read: <T>(path: string) => Promise<T[]>;
}

async function signIn(url: string, key: string, email: string, password: string): Promise<Api> {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('No se pudo entrar: revisa el correo y la contraseña.');
  const { access_token: token } = (await response.json()) as { access_token: string };
  const headers = {
    apikey: key,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  return {
    rpc: async <T>(name: string, args: Record<string, unknown>): Promise<Outcome<T>> => {
      const result = await fetch(`${url}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
      const body: unknown = await result.json();
      if (result.ok) return { ok: true, value: body as T };
      const error = body as { code?: string; message?: string };
      const code =
        error.code === 'P0001' && error.message
          ? error.message
          : (error.code ?? String(result.status));
      return { ok: false, code };
    },
    read: async <T>(path: string): Promise<T[]> => {
      const result = await fetch(`${url}/rest/v1/${path}`, { headers });
      if (!result.ok)
        throw new Error(
          `No se pudo leer ${path.split('?')[0] ?? path} (${String(result.status)}).`,
        );
      return (await result.json()) as T[];
    },
  };
}

interface Profile {
  status: string;
  business?: { name: string };
  permissions?: string[];
}
interface CategoryRow {
  id: string;
  name: string;
  prefix: string | null;
  active: boolean;
}
interface SupplierRow {
  id: string;
  name: string;
  active: boolean;
}
interface ProductRow {
  product_id: string;
  code: string;
  name: string;
}
interface ProductJson {
  id: string;
  code: string;
  name: string;
  price: number;
  stock: number;
  unit_cost: number | null;
}
type CreateResult =
  | { status: 'ok' | 'replay'; product: ProductJson }
  | { status: 'similar'; candidates: { id: string; code: string; name: string }[] };

// ── Main ───────────────────────────────────────────────────────────────────────

async function main(): Promise<number> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      url: { type: 'string', default: process.env.IMPORT_SUPABASE_URL },
      clave: { type: 'string', default: process.env.IMPORT_SUPABASE_KEY },
      correo: { type: 'string', default: process.env.IMPORT_EMAIL },
      aplicar: { type: 'boolean', default: false },
    },
  });
  const [path] = positionals;
  if (!path) {
    console.log(
      'Uso: node scripts/importar-productos.ts <archivo.csv> [--url … --clave … --correo …] [--aplicar]',
    );
    return 1;
  }

  // 1. The file, on its own.
  const { rows, problems } = parseImportFile(readFileSync(path, 'utf8'));
  for (const problem of problems)
    console.log(`  ✖ Línea ${String(problem.line)}: ${problem.message}`);
  printTotals('Archivo', fileTotals(rows));
  const needs = catalogNeeds(rows);
  console.log(`  Categorías: ${needs.categories.map((c) => `${c.name} (${c.prefix})`).join(', ')}`);
  console.log(`  Proveedores: ${needs.suppliers.join(', ') || 'ninguno'}`);
  if (problems.length > 0) {
    console.log(
      `\n${String(problems.length)} línea(s) con problemas. Corrígelas en el archivo y vuelve a correrlo.`,
    );
    return 1;
  }
  if (!values.url || !values.clave || !values.correo) {
    console.log(
      '\nEl archivo está bien. Para ver qué cambiaría en la base, agrega --url, --clave y --correo.',
    );
    return 0;
  }

  // 2. Sign in and check who we are and where.
  const input = lineReader();
  try {
    const host = new URL(values.url).host;
    const password = await input.ask(`\nContraseña de ${values.correo}: `, true);
    const api = await signIn(values.url, values.clave, values.correo, password);
    const profile = await api.rpc<Profile>('get_my_profile', {});
    if (!profile.ok || profile.value.status !== 'ok' || !profile.value.business) {
      console.log('Esa cuenta no tiene un perfil activo en este negocio.');
      return 1;
    }
    const permissions = new Set(profile.value.permissions ?? []);
    if (!permissions.has('business.configure') || !permissions.has('inventory.restock')) {
      console.log('Esa cuenta no es Administrador: no puede crear categorías ni productos.');
      return 1;
    }
    const businessName = profile.value.business.name;
    console.log(`Conectado a «${businessName}» en ${host}.`);

    // 3. Plan against what the database already has.
    const plan = async () => {
      const [categories, suppliers, products] = await Promise.all([
        api.read<CategoryRow>('v_categories?select=id,name,prefix,active'),
        api.read<SupplierRow>('v_suppliers?select=id,name,active'),
        api.read<ProductRow>('v_products_status?select=product_id,code,name'),
      ]);
      return { categories, suppliers, products };
    };
    const current = await plan();
    const categoryByName = new Map(current.categories.map((c) => [normalizeName(c.name), c]));
    const supplierByName = new Map(current.suppliers.map((s) => [normalizeName(s.name), s]));
    const fileIds = new Set(rows.map((row) => row.productId));
    const existingIds = new Set(current.products.map((p) => p.product_id));
    const existingByName = new Map(current.products.map((p) => [normalizeName(p.name), p]));

    const conflicts: string[] = [];
    const newCategories = needs.categories.filter((need) => {
      const found = categoryByName.get(normalizeName(need.name));
      if (!found) {
        const prefixOwner = current.categories.find((c) => c.prefix === need.prefix);
        if (prefixOwner)
          conflicts.push(`El prefijo ${need.prefix} ya es de la categoría «${prefixOwner.name}».`);
        return true;
      }
      if (found.prefix !== need.prefix) {
        conflicts.push(
          `La categoría «${found.name}» ya existe con el prefijo ${found.prefix ?? '—'}, no ${need.prefix}.`,
        );
      }
      if (!found.active)
        conflicts.push(
          `La categoría «${found.name}» está desactivada: actívala en Perfil → Negocio.`,
        );
      return false;
    });
    const newSuppliers = needs.suppliers.filter((name) => {
      const found = supplierByName.get(normalizeName(name));
      if (found && !found.active)
        conflicts.push(
          `El proveedor «${found.name}» está desactivado: actívalo en Perfil → Negocio.`,
        );
      return !found;
    });
    const alreadyLoaded = rows.filter((row) => existingIds.has(row.productId));
    const nameClashes = rows.filter((row) => {
      const found = existingByName.get(normalizeName(row.name));
      return found !== undefined && !fileIds.has(found.product_id);
    });
    const toCreate = rows.length - alreadyLoaded.length - nameClashes.length;

    console.log('\nQué cambiaría');
    console.log(
      `  Categorías nuevas: ${newCategories.map((c) => `${c.name} (${c.prefix})`).join(', ') || 'ninguna'}`,
    );
    console.log(`  Proveedores nuevos: ${newSuppliers.join(', ') || 'ninguno'}`);
    console.log(`  Productos nuevos: ${String(toCreate)}`);
    if (alreadyLoaded.length > 0)
      console.log(`  Ya cargados antes (se saltan): ${String(alreadyLoaded.length)}`);
    for (const row of nameClashes) {
      const found = existingByName.get(normalizeName(row.name));
      console.log(
        `  ⚠ Línea ${String(row.line)}: «${row.name}» ya existe como ${found?.code ?? '?'} y no se cargará.`,
      );
    }
    for (const conflict of conflicts) console.log(`  ✖ ${conflict}`);
    if (conflicts.length > 0) {
      console.log('\nResuelve lo marcado con ✖ antes de cargar.');
      return 1;
    }
    if (!values.aplicar) {
      console.log('\nNo se cambió nada. Para cargar, repite el mismo comando con --aplicar.');
      return 0;
    }

    // 4. Confirm, then write. A run with nothing new only replays, so it needs no confirmation.
    const hasChanges = toCreate > 0 || newCategories.length > 0 || newSuppliers.length > 0;
    const typed = !hasChanges
      ? 'CARGAR'
      : await input.ask(
          `\nVas a cargar ${String(toCreate)} producto(s) en «${businessName}» (${host}). Escribe CARGAR para seguir: `,
        );
    if (typed !== 'CARGAR') {
      console.log('Cancelado. No se cambió nada.');
      return 1;
    }

    for (const name of newSuppliers) {
      const saved = await api.rpc('save_supplier', { p_name: name });
      if (!saved.ok) throw new Error(`No se pudo crear el proveedor «${name}» (${saved.code}).`);
      console.log(`  ✓ Proveedor ${name}`);
    }
    for (const category of newCategories) {
      const saved = await api.rpc('save_category', {
        p_name: category.name,
        p_prefix: category.prefix,
      });
      if (!saved.ok)
        throw new Error(`No se pudo crear la categoría «${category.name}» (${saved.code}).`);
      console.log(`  ✓ Categoría ${category.name} (${category.prefix})`);
    }
    const after = await plan();
    const categoryId = new Map(after.categories.map((c) => [normalizeName(c.name), c.id]));
    const supplierId = new Map(after.suppliers.map((s) => [normalizeName(s.name), s.id]));

    const counts = { created: 0, replayed: 0, skipped: 0, failed: 0 };
    const stored: ProductJson[] = [];
    const create = (row: ImportRow, confirmSimilar: boolean) =>
      api.rpc<CreateResult>('create_product', {
        p_idempotency_key: row.idempotencyKey,
        p_id: row.productId,
        p_name: row.name,
        p_category_id: categoryId.get(normalizeName(row.category)),
        p_supplier_id: row.supplier === null ? null : supplierId.get(normalizeName(row.supplier)),
        p_price: row.priceColones,
        p_min_stock: row.minStock,
        p_initial_qty: row.quantity,
        p_unit_cost: row.unitCostColones,
        p_confirm_similar: confirmSimilar,
      });

    for (const row of rows) {
      let result = await create(row, false);
      if (result.ok && result.value.status === 'similar') {
        const ids = result.value.candidates.map((c) => c.id);
        if (canConfirmSimilar(ids, fileIds)) {
          result = await create(row, true);
        } else {
          const names = result.value.candidates.map((c) => `${c.name} (${c.code})`).join(', ');
          console.log(
            `  ⚠ Línea ${String(row.line)}: «${row.name}» se parece a ${names}, que ya existía. No se cargó.`,
          );
          counts.skipped += 1;
          continue;
        }
      }
      if (!result.ok) {
        console.log(`  ✖ Línea ${String(row.line)}: «${row.name}» no se cargó (${result.code}).`);
        counts.failed += 1;
        continue;
      }
      if (result.value.status === 'similar') {
        counts.skipped += 1;
        continue;
      }
      stored.push(result.value.product);
      if (result.value.status === 'replay') counts.replayed += 1;
      else counts.created += 1;
    }

    // 5. Report and reconcile with what the database returned.
    console.log(
      `\nListo: ${String(counts.created)} creado(s), ${String(counts.replayed)} ya estaban, ` +
        `${String(counts.skipped)} saltado(s), ${String(counts.failed)} con error.`,
    );
    printTotals(
      'Lo que guardó la base (para cuadrar con el archivo)',
      stored.reduce<FileTotals>(
        (totals, product) => ({
          products: totals.products + 1,
          units: totals.units + product.stock,
          valueAtPriceColones: totals.valueAtPriceColones + product.stock * product.price,
          valueAtCostColones: totals.valueAtCostColones + product.stock * (product.unit_cost ?? 0),
        }),
        { products: 0, units: 0, valueAtPriceColones: 0, valueAtCostColones: 0 },
      ),
    );
    return counts.failed + counts.skipped > 0 ? 1 : 0;
  } finally {
    input.close();
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(`\n${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  },
);
