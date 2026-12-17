import { useId } from 'react';

import { sparkPaths } from '@/shared/domain/charts';

import styles from './AreaSpark.module.css';

interface AreaSparkProps {
  points: readonly number[];
  /** What the trend says in words, for screen readers (e.g. "Sube de ₡0 a ₡38 000"). */
  description: string;
}

const WIDTH = 300;
const HEIGHT = 56;

/** Small trend chart for the dark HeroCard, in plain SVG (ADR-048). */
export function AreaSpark({ points, description }: AreaSparkProps) {
  const gradientId = useId();
  const { line, area } = sparkPaths(points, WIDTH, HEIGHT);
  if (line === '') return null;
  return (
    <svg
      className={styles.spark}
      viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={description}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-gold-bright)" stopOpacity="0.45" />
          <stop offset="1" stopColor="var(--color-gold-bright)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path className={styles.line} d={line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
