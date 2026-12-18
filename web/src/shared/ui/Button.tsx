import type { ButtonHTMLAttributes, Ref } from 'react';

import { practice } from '@/shared/domain/practice';

import styles from './Button.module.css';
import { buttonRole, type ButtonVariant } from './buttonRole';
import { cx } from './cx';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** `sm` is 44 px (the minimum touch target); `lg` is the 54 px main action of a screen. */
  size?: 'sm' | 'lg';
  /** Takes the full width of its container. */
  block?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

/** Pill button with at least a 44 px touch target (RF-UX-06). */
export function Button({
  variant = 'primary',
  size = 'sm',
  block = false,
  className,
  type = 'button',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  const role = buttonRole(variant);
  return (
    <button
      type={type}
      className={cx(styles.button, styles[role], styles[size], block && styles.block, className)}
      onClick={(event) => {
        // Practice mode (ADR-047): a save button does nothing, not even submit its form.
        if (role === 'save' && practice.isActive()) {
          event.preventDefault();
          practice.blocked();
          return;
        }
        onClick?.(event);
      }}
      {...rest}
    >
      {variant === 'save' && (
        <span className={styles.check} aria-hidden="true">
          ✓
        </span>
      )}
      {children}
    </button>
  );
}
