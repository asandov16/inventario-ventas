import { describe, expect, it } from 'vitest';

import { scrubReport, scrubText, scrubUrl } from './monitoringScrub';

describe('scrubText', () => {
  it.each([
    ['Llamar al 1230-0001', 'Llamar al [teléfono]'],
    ['tel +50612300001', 'tel [teléfono]'],
    ['tel 506 1230 0001', 'tel [teléfono]'],
    ['correo ana.prueba@example.com', 'correo [correo]'],
    ['Abono de ₡16 600 guardado', 'Abono de ₡[monto] guardado'],
    ['Saldo ₡33.400', 'Saldo ₡[monto]'],
    ['key eyJhbGciOi.eyJyb2xlIjoi.c2lnbmF0dXJl', 'key [token]'],
    ['key sb_publishable_abc123', 'key [token]'],
  ])('%j → %j', (input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it('leaves IDs, UUIDs and hashed file names alone', () => {
    expect(scrubText('sale 1b2c3d4e-1234-5678-9abc-def012345678')).toBe(
      'sale 1b2c3d4e-1234-5678-9abc-def012345678',
    );
    expect(scrubText('id 7d0e12345678a9b0')).toBe('id 7d0e12345678a9b0');
    expect(scrubText('/assets/index-12345678.js')).toBe('/assets/index-12345678.js');
  });

  it('leaves ordinary error text alone', () => {
    expect(scrubText("Cannot read properties of undefined (reading 'id')")).toBe(
      "Cannot read properties of undefined (reading 'id')",
    );
  });
});

describe('scrubUrl', () => {
  it('drops the query and the fragment', () => {
    expect(
      scrubUrl('https://x.supabase.co/rest/v1/v_sales_list?customer_name=ilike.*ana*#top'),
    ).toBe('https://x.supabase.co/rest/v1/v_sales_list');
    expect(scrubUrl('https://app.example/historial?cliente=1b2c')).toBe(
      'https://app.example/historial',
    );
  });
});

describe('scrubReport', () => {
  it('cleans every text, drops request data and keeps the stack', () => {
    const event = {
      message: 'No se pudo cobrar a 1230-0004',
      user: { email: 'ana.prueba@example.com', ip_address: '127.0.0.1' },
      extra: { anything: 'Leonor Villalta' },
      request: {
        url: 'https://app.example/por-cobrar?cuenta=abc',
        headers: { 'User-Agent': 'x' },
        cookies: 'a=b',
        query_string: 'cuenta=abc',
      },
      exception: {
        values: [
          {
            type: 'TypeError',
            value: 'Bad total ₡38 000 for 1230-0004',
            stacktrace: { frames: [{ filename: 'app:///assets/index.js', lineno: 10 }] },
          },
        ],
      },
      breadcrumbs: [
        {
          category: 'fetch',
          data: { url: 'https://x.supabase.co/rest/v1/rpc/search_customers?q=ana' },
        },
        { category: 'navigation', data: { from: '/vender?x=1', to: '/historial?cliente=1' } },
      ],
    };
    expect(scrubReport(event)).toEqual({
      message: 'No se pudo cobrar a [teléfono]',
      request: { url: 'https://app.example/por-cobrar' },
      exception: {
        values: [
          {
            type: 'TypeError',
            value: 'Bad total ₡[monto] for [teléfono]',
            stacktrace: { frames: [{ filename: 'app:///assets/index.js', lineno: 10 }] },
          },
        ],
      },
      breadcrumbs: [{ category: 'fetch' }, { category: 'navigation' }],
    });
  });

  it('keeps every technical field Sentry needs exactly as it was', () => {
    const event = {
      event_id: '7d0e12345678a9b0c1d2e3f4a5b6c7d8',
      release: 'v0.1.4',
      environment: 'production',
      timestamp: 1765990000.123,
      sdk: { name: 'sentry.javascript.react', version: '11.25.0' },
      contexts: {
        trace: { trace_id: '4bf92f3577b34da6a3ce929d0e0e4736', span_id: '00f06712345678b7' },
      },
      debug_meta: {
        images: [{ type: 'sourcemap', debug_id: 'a1b2c3d4-1234-5678-9abc-def012345678' }],
      },
      exception: {
        values: [
          {
            type: 'Error',
            value: 'Prueba de Sentry',
            mechanism: { type: 'onerror', handled: false },
            stacktrace: {
              frames: [
                {
                  filename: 'https://app.example/assets/index-12345678.js',
                  abs_path: 'https://app.example/assets/index-12345678.js',
                  function: 'Ti',
                  lineno: 3,
                  colno: 12345678,
                },
              ],
            },
          },
        ],
      },
    };
    expect(scrubReport(event)).toEqual(event);
  });

  it('does not change the report it receives', () => {
    const event = { message: '1230-0001' };
    scrubReport(event);
    expect(event.message).toBe('1230-0001');
  });
});
