import { describe, expect, it } from 'vitest';

import {
  canConfirmSimilar,
  catalogNeeds,
  detectDelimiter,
  fileTotals,
  normalizeName,
  parseCsv,
  parseImportFile,
  uuidV5,
} from './rows.ts';

const HEADER = 'fila_origen,categoria,prefijo,proveedor,nombre,precio,costo,cantidad,minimo,nota';

const file = (...lines: string[]): string => [HEADER, ...lines].join('\n');

describe('parseCsv', () => {
  it('handles quotes, doubled quotes, CRLF and a BOM', () => {
    const text = '﻿a,b\r\n"Crema, grande","Dice ""hola"""\r\n';
    expect(parseCsv(text, ',')).toEqual([
      ['a', 'b'],
      ['Crema, grande', 'Dice "hola"'],
    ]);
  });

  it('keeps the last record without a trailing newline', () => {
    expect(parseCsv('a;b\n1;2', ';')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});

describe('detectDelimiter', () => {
  it('picks semicolon when the header uses it', () => {
    expect(detectDelimiter('categoria;prefijo;nombre\nx;y;z')).toBe(';');
    expect(detectDelimiter(HEADER)).toBe(',');
  });
});

describe('uuidV5', () => {
  it('matches the RFC 4122 example (DNS namespace)', () => {
    expect(uuidV5('www.example.com', '6ba7b810-9dad-11d1-80b4-00c04fd430c8')).toBe(
      '2ed6657d-e927-568b-95e1-2665a8aea6a2',
    );
  });

  it('is stable for the same name', () => {
    expect(uuidV5('product:crema')).toBe(uuidV5('product:crema'));
    expect(uuidV5('product:crema')).not.toBe(uuidV5('product:jabon'));
  });
});

describe('normalizeName', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(normalizeName('  Jabón   de  AVENA ')).toBe('jabon de avena');
  });
});

describe('parseImportFile', () => {
  it('reads valid rows with ids derived from the name', () => {
    const { rows, problems } = parseImportFile(
      file(
        '2,Cuidado Personal,cph,Proveedor Uno,Crema Prueba,13000,10000,2,,',
        '3,Joyería,JOY,,Anillo Prueba,5000,,1,1,',
      ),
    );
    expect(problems).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      line: 2,
      category: 'Cuidado Personal',
      prefix: 'CPH',
      supplier: 'Proveedor Uno',
      name: 'Crema Prueba',
      priceColones: 13000,
      unitCostColones: 10000,
      quantity: 2,
      minStock: 0,
      productId: uuidV5('product:crema prueba'),
      idempotencyKey: uuidV5('create:crema prueba'),
    });
    expect(rows[1]).toMatchObject({ supplier: null, unitCostColones: null, minStock: 1 });
  });

  it('reports every problem with its line and skips the bad rows', () => {
    const { rows, problems } = parseImportFile(
      file(
        '2,Cuidado Personal,CPH,,Crema Prueba,13000,10000,2,0,',
        '3,Cuidado Personal,CP1,,X,0,abc,-1,0,',
        '4,Cuidado Personal,OTR,,Jabón Prueba,1000,,1,0,',
        '5,Otra Línea,CPH,,Loción Prueba,1000,,1,0,',
        '6,Cuidado Personal,CPH,,CREMA  prueba,1000,,1,0,',
      ),
    );
    expect(rows.map((row) => row.line)).toEqual([2]);
    expect(problems.map((problem) => problem.line)).toEqual([3, 4, 5, 6]);
    expect(problems[0]?.message).toContain('nombre');
    expect(problems[0]?.message).toContain('prefijo');
    expect(problems[0]?.message).toContain('precio');
    expect(problems[0]?.message).toContain('costo');
    expect(problems[0]?.message).toContain('cantidad');
    expect(problems[1]?.message).toContain('ya usa el prefijo CPH');
    expect(problems[2]?.message).toContain('ya es de otra categoría');
    expect(problems[3]?.message).toContain('se repite (línea 2)');
  });

  it('rejects a file without the required columns', () => {
    const { rows, problems } = parseImportFile('nombre,precio\nCrema,100');
    expect(rows).toEqual([]);
    expect(problems[0]?.message).toContain('categoria');
  });

  it('reads a semicolon file saved by Excel', () => {
    const text =
      'categoria;prefijo;nombre;precio;cantidad\r\nPerfumes;PER;Perfume Prueba;20000;3\r\n';
    expect(parseImportFile(text).rows[0]).toMatchObject({ name: 'Perfume Prueba', quantity: 3 });
  });
});

describe('fileTotals and catalogNeeds', () => {
  const { rows } = parseImportFile(
    file(
      '2,Cuidado Personal,CPH,Proveedor Uno,Crema Prueba,13000,10000,2,0,',
      '3,Cuidado Personal,CPH,proveedor uno,Jabón Prueba,1000,,3,0,',
      '4,Joyería,JOY,Proveedor Dos,Anillo Prueba,5000,4000,1,0,',
    ),
  );

  it('adds units and value at price and cost (no cost counts as 0)', () => {
    expect(fileTotals(rows)).toEqual({
      products: 3,
      units: 6,
      valueAtPriceColones: 2 * 13000 + 3 * 1000 + 5000,
      valueAtCostColones: 2 * 10000 + 4000,
    });
  });

  it('lists each category and supplier once', () => {
    expect(catalogNeeds(rows)).toEqual({
      categories: [
        { name: 'Cuidado Personal', prefix: 'CPH' },
        { name: 'Joyería', prefix: 'JOY' },
      ],
      suppliers: ['Proveedor Uno', 'Proveedor Dos'],
    });
  });
});

describe('canConfirmSimilar', () => {
  const fileIds = new Set(['a', 'b']);
  it('confirms only when every candidate came from the file', () => {
    expect(canConfirmSimilar(['a'], fileIds)).toBe(true);
    expect(canConfirmSimilar(['a', 'b'], fileIds)).toBe(true);
    expect(canConfirmSimilar(['a', 'z'], fileIds)).toBe(false);
    expect(canConfirmSimilar([], fileIds)).toBe(false);
  });
});
