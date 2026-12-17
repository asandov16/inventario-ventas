import type { ReactNode } from 'react';

import styles from './HeroCard.module.css';

interface HeroCardProps {
  label: string;
  value: ReactNode;
  /** Short gold pill beside the number, e.g. "▲ 12 % vs. la semana anterior". */
  chip?: string | undefined;
  /** A line under the number, e.g. "8 ventas". */
  note?: string | undefined;
  /** Something drawn at the bottom, usually an AreaSpark. */
  children?: ReactNode;
}

/**
 * The main number of a screen on a dark card (prototype v3 .hero, ADR-048). It is never a
 * button: what can be tapped lives elsewhere.
 */
export function HeroCard({ label, value, chip, note, children }: HeroCardProps) {
  return (
    <section className={styles.hero} aria-label={label}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      {(chip ?? note) !== undefined && (
        <p className={styles.meta}>
          {chip !== undefined && <span className={styles.chip}>{chip}</span>}
          {note !== undefined && <span className={styles.note}>{note}</span>}
        </p>
      )}
      {children}
    </section>
  );
}
