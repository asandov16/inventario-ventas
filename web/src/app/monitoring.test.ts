import { describe, expect, it } from 'vitest';

import { AppError } from '@/shared/api/errors';

import { isReportable } from './monitoring';

describe('isReportable', () => {
  it('reports bugs and unknown errors', () => {
    expect(isReportable(new TypeError('x is undefined'))).toBe(true);
    expect(isReportable(new AppError('unknown', 'Algo salió mal'))).toBe(true);
  });

  it('does not report what the app already explains on screen', () => {
    expect(isReportable(new AppError('business', 'No alcanza', 'payment_exceeds_balance'))).toBe(
      false,
    );
    expect(isReportable(new AppError('network', 'Sin internet'))).toBe(false);
    expect(isReportable(new AppError('auth', 'Vuelve a entrar'))).toBe(false);
  });
});
