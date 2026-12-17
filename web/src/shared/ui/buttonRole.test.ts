import { describe, expect, it } from 'vitest';

import { buttonRole } from './buttonRole';

describe('buttonRole', () => {
  it('maps the v1 names to the Interface v2 roles', () => {
    expect(buttonRole('primary')).toBe('go');
    expect(buttonRole('light')).toBe('ghost');
    expect(buttonRole('gold')).toBe('save');
  });

  it('keeps the v2 roles as they are', () => {
    expect(['save', 'go', 'ghost', 'danger'].map((v) => buttonRole(v as 'save'))).toEqual([
      'save',
      'go',
      'ghost',
      'danger',
    ]);
  });
});
