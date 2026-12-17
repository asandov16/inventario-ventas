import type { ReactNode } from 'react';

import { cx } from './cx';
import styles from './IconTile.module.css';

export type IconTileTone = 'brand' | 'gold' | 'ok' | 'warn' | 'bad' | 'muted' | 'deep';

interface IconTileProps {
  children: ReactNode;
  tone?: IconTileTone;
  size?: 'md' | 'sm';
}

/**
 * A small colored square with an icon (prototype v3 .it). Decorative: the words beside it
 * always say the same, so the color is never the only signal (ADR-048).
 */
export function IconTile({ children, tone = 'brand', size = 'md' }: IconTileProps) {
  return (
    <span className={cx(styles.tile, styles[tone], styles[size])} aria-hidden="true">
      {children}
    </span>
  );
}
