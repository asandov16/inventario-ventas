import { donutArcs } from '@/shared/domain/charts';

import styles from './Donut.module.css';

export type ChartTone = 'brand' | 'gold' | 'ok' | 'warn' | 'bad' | 'deep';

export interface DonutSegment {
  key: string;
  value: number;
  tone: ChartTone;
}

interface DonutProps {
  segments: readonly DonutSegment[];
  /** Big text in the middle, e.g. "12". */
  centerValue: string;
  /** Small text under it, e.g. "ventas". */
  centerLabel: string;
  /** What the chart says in words, for screen readers (e.g. "9 de contado y 3 a pagos"). */
  description: string;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Ring chart in plain SVG (ADR-048, no library). The legend beside it is the caller's. */
export function Donut({ segments, centerValue, centerLabel, description }: DonutProps) {
  const arcs = donutArcs(segments.map((segment) => segment.value));
  return (
    <svg className={styles.donut} viewBox="0 0 100 100" role="img" aria-label={description}>
      <circle className={styles.track} cx="50" cy="50" r={RADIUS} />
      {segments.map((segment, index) => {
        const arc = arcs[index];
        if (!arc || arc.share === 0) return null;
        return (
          <circle
            key={segment.key}
            className={styles[segment.tone]}
            cx="50"
            cy="50"
            r={RADIUS}
            strokeDasharray={`${String(arc.share * CIRCUMFERENCE)} ${String(CIRCUMFERENCE)}`}
            strokeDashoffset={-arc.start * CIRCUMFERENCE}
            transform="rotate(-90 50 50)"
          />
        );
      })}
      <text className={styles.value} x="50" y="50" aria-hidden="true">
        {centerValue}
      </text>
      <text className={styles.label} x="50" y="64" aria-hidden="true">
        {centerLabel}
      </text>
    </svg>
  );
}
