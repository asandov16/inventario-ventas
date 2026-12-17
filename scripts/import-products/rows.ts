/**
 * Pure part of the product import (`scripts/importar-productos.ts`): reads the CSV, validates
 * every row with the same rules the database enforces, and derives deterministic ids so a
 * second run replays instead of duplicating. No network, no file system.
 */
import { createHash } from 'node:crypto';

/** One product to load, already validated. */
export interface ImportRow {
  /** 1-based line in the CSV (header is line 1). */
  line: number;
  category: string;
  prefix: string;
  supplier: string | null;
  name: string;
  priceColones: number;
  /** Null when the cell is empty: the product starts without a cost. */
  unitCostColones: number | null;
  quantity: number;
  minStock: number;
  /** Deterministic product id and idempotency key, from the normalized name. */
  productId: string;
  idempotencyKey: string;
}

export interface RowProblem {
  line: number;
  message: string;
}

export interface ParseResult {
  rows: ImportRow[];
  problems: RowProblem[];
}

export interface FileTotals {
  products: number;
  units: number;
  valueAtPriceColones: number;
  valueAtCostColones: number;
}

const REQUIRED_COLUMNS = ['categoria', 'prefijo', 'nombre', 'precio', 'cantidad'] as const;
const PREFIX_PATTERN = /^[A-Z]{2,5}$/;
const INTEGER_PATTERN = /^\d+$/;

/** Fixed namespace for this import's UUID v5 ids. Changing it would duplicate products. */
const NAMESPACE = '6f1c2b0e-8d4a-4c3e-9b7f-2a5d1e0c9f41';

/** Lowercase, unaccented, single-spaced: two names that only differ in these are the same. */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** RFC 4122 version 5 UUID (SHA-1 of namespace + name). */
export function uuidV5(name: string, namespace: string = NAMESPACE): string {
  const namespaceBytes = Buffer.from(namespace.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1').update(namespaceBytes).update(name, 'utf8').digest();
  const bytes = hash.subarray(0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Splits CSV text into records. Handles quotes, doubled quotes, CRLF and a leading BOM. */
export function parseCsv(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;
  const source = text.startsWith('﻿') ? text.slice(1) : text;
  for (let i = 0; i < source.length; i += 1) {
    const char = source.charAt(i);
    if (inQuotes) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      record.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records;
}

/** Comma unless the header line has more semicolons (Excel in Spanish saves with `;`). */
export function detectDelimiter(text: string): string {
  const header = text.split(/\r?\n/, 1)[0] ?? '';
  const semicolons = header.split(';').length;
  const commas = header.split(',').length;
  return semicolons > commas ? ';' : ',';
}

function readInteger(raw: string): number | null {
  const value = raw.trim();
  return INTEGER_PATTERN.test(value) ? Number(value) : null;
}

/** Parses and validates the whole file. Every problem is reported, not just the first. */
export function parseImportFile(text: string): ParseResult {
  const records = parseCsv(text, detectDelimiter(text)).filter((record) =>
    record.some((cell) => cell.trim() !== ''),
  );
  const [header, ...body] = records;
  if (!header) return { rows: [], problems: [{ line: 1, message: 'El archivo está vacío.' }] };

  const columns = header.map((name) => name.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));
  if (missing.length > 0) {
    return {
      rows: [],
      problems: [{ line: 1, message: `Faltan columnas: ${missing.join(', ')}.` }],
    };
  }
  const cell = (record: string[], name: string): string => {
    const index = columns.indexOf(name);
    return index === -1 ? '' : (record[index] ?? '').trim();
  };

  const rows: ImportRow[] = [];
  const problems: RowProblem[] = [];
  const prefixByCategory = new Map<string, string>();
  const categoryByPrefix = new Map<string, string>();
  const lineByName = new Map<string, number>();

  body.forEach((record, index) => {
    const line = index + 2;
    const rowProblems: string[] = [];
    const category = cell(record, 'categoria');
    const prefix = cell(record, 'prefijo').toUpperCase();
    const name = cell(record, 'nombre').replace(/\s+/g, ' ');
    const supplier = cell(record, 'proveedor');
    const price = readInteger(cell(record, 'precio'));
    const costRaw = cell(record, 'costo');
    const cost = costRaw === '' ? null : readInteger(costRaw);
    const quantity = readInteger(cell(record, 'cantidad'));
    const minRaw = cell(record, 'minimo');
    const minStock = minRaw === '' ? 0 : readInteger(minRaw);

    if (name.length < 2) rowProblems.push('el nombre necesita al menos 2 letras');
    if (category.length < 2) rowProblems.push('falta la categoría');
    if (!PREFIX_PATTERN.test(prefix)) rowProblems.push('el prefijo debe ser de 2 a 5 letras');
    if (price === null || price <= 0)
      rowProblems.push('el precio debe ser un número entero mayor que 0');
    if (costRaw !== '' && cost === null) rowProblems.push('el costo debe ser un número entero');
    if (quantity === null) rowProblems.push('la cantidad debe ser un número entero (0 o más)');
    if (minStock === null) rowProblems.push('el mínimo debe ser un número entero (0 o más)');

    const categoryKey = normalizeName(category);
    const knownPrefix = prefixByCategory.get(categoryKey);
    if (knownPrefix !== undefined && knownPrefix !== prefix) {
      rowProblems.push(`la categoría «${category}» ya usa el prefijo ${knownPrefix}`);
    }
    const knownCategory = categoryByPrefix.get(prefix);
    if (knownCategory !== undefined && knownCategory !== categoryKey) {
      rowProblems.push(`el prefijo ${prefix} ya es de otra categoría`);
    }

    const nameKey = normalizeName(name);
    const firstLine = lineByName.get(nameKey);
    if (firstLine !== undefined) {
      rowProblems.push(`el nombre se repite (línea ${String(firstLine)})`);
    }

    if (rowProblems.length > 0 || price === null || quantity === null || minStock === null) {
      problems.push({ line, message: rowProblems.join('; ') });
      return;
    }

    prefixByCategory.set(categoryKey, prefix);
    categoryByPrefix.set(prefix, categoryKey);
    lineByName.set(nameKey, line);
    rows.push({
      line,
      category,
      prefix,
      supplier: supplier === '' ? null : supplier,
      name,
      priceColones: price,
      unitCostColones: cost,
      quantity,
      minStock,
      productId: uuidV5(`product:${nameKey}`),
      idempotencyKey: uuidV5(`create:${nameKey}`),
    });
  });

  return { rows, problems };
}

/** Totals to reconcile against the notebook and against what the database stored. */
export function fileTotals(rows: readonly ImportRow[]): FileTotals {
  return rows.reduce<FileTotals>(
    (totals, row) => ({
      products: totals.products + 1,
      units: totals.units + row.quantity,
      valueAtPriceColones: totals.valueAtPriceColones + row.quantity * row.priceColones,
      valueAtCostColones: totals.valueAtCostColones + row.quantity * (row.unitCostColones ?? 0),
    }),
    { products: 0, units: 0, valueAtPriceColones: 0, valueAtCostColones: 0 },
  );
}

/** Categories and suppliers the file needs, each once, in the order they first appear. */
export function catalogNeeds(rows: readonly ImportRow[]): {
  categories: { name: string; prefix: string }[];
  suppliers: string[];
} {
  const categories = new Map<string, { name: string; prefix: string }>();
  const suppliers = new Map<string, string>();
  for (const row of rows) {
    const categoryKey = normalizeName(row.category);
    if (!categories.has(categoryKey))
      categories.set(categoryKey, { name: row.category, prefix: row.prefix });
    if (row.supplier !== null) {
      const supplierKey = normalizeName(row.supplier);
      if (!suppliers.has(supplierKey)) suppliers.set(supplierKey, row.supplier);
    }
  }
  return { categories: [...categories.values()], suppliers: [...suppliers.values()] };
}

/**
 * A "similar name" answer may be confirmed only when every candidate came from this same file
 * (e.g. two shades of one lipstick). A candidate that already existed means the row could be a
 * product the business already has, so it is skipped for a person to decide.
 */
export function canConfirmSimilar(
  candidateIds: readonly string[],
  fileProductIds: ReadonlySet<string>,
): boolean {
  return candidateIds.length > 0 && candidateIds.every((id) => fileProductIds.has(id));
}
