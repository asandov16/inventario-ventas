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

  it('does not change the report it receives', () => {
    const event = { message: '1230-0001' };
    scrubReport(event);
    expect(event.message).toBe('1230-0001');
  });
});
