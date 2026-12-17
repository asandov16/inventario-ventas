import type { ReactNode } from 'react';

import { cx } from './cx';
import styles from './StatTile.module.css';

export type StatTileTone = 'plain' | 'gold' | 'bright';
export type BarTone = 'brand' | 'ok' | 'warn' | 'bad' | 'gold';

const BAR_CLASS: Record<BarTone, string> = {
  brand: 'barBrand',
  ok: 'barOk',
  warn: 'barWarn',
  bad: 'barBad',
  gold: 'barGold',
};

interface StatTileProps {
  label: string;
  value: ReactNode;
  note?: string | undefined;
  /** Optional bar from 0 to 100; the note says the number in words. */
  bar?: { percent: number; tone?: BarTone } | undefined;
  tone?: StatTileTone;
}

/** A number with its label on a card (prototype v3 .tile): white, soft gold or bright gold. */
export function StatTile({ label, value, note, bar, tone = 'plain' }: StatTileProps) {
  const percent = bar ? Math.max(0, Math.min(100, bar.percent)) : 0;
  const barClass = BAR_CLASS[bar?.tone ?? 'brand'];
  return (
    <div className={cx(styles.tile, styles[tone])}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      {bar && (
        <div className={styles.bar} aria-hidden="true">
          <i className={styles[barClass]} style={{ width: `${String(percent)}%` }} />
        </div>
      )}
      {note !== undefined && <p className={styles.note}>{note}</p>}
    </div>
  );
}
