// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { practice } from '@/shared/domain/practice';

import { Button } from './Button';

describe('Button in practice mode (ADR-047)', () => {
  afterEach(() => {
    practice.stop();
  });

  it('a save button neither runs its action nor submits its form during practice', () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    const blocked = vi.fn();
    const off = practice.onBlocked(blocked);
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit" variant="save" onClick={onClick}>
          Guardar
        </Button>
      </form>,
    );

    practice.start();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(blocked).toHaveBeenCalledOnce();

    practice.stop();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledOnce();
    off();
  });

  it('other buttons keep working during practice (Siguiente, Atrás, Salir)', () => {
    const onClick = vi.fn();
    render(
      <Button variant="go" onClick={onClick}>
        Siguiente
      </Button>,
    );
    practice.start();
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
