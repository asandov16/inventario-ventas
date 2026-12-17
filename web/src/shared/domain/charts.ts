/**
 * Maths for the plain-SVG charts of Interface v2 (ADR-048: no chart library).
 * Pure functions: the components only draw what these return.
 */

/**
 * Whole percentages that always add up to 100 (largest remainder), so a donut's legend
 * never reads 33 % + 33 % + 33 %. All zeros → all zeros.
 */
export function wholePercentages(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (total === 0) return values.map(() => 0);
  const exact = values.map((value) => (Math.max(0, value) * 100) / total);
  const floors = exact.map(Math.floor);
  let missing = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of order) {
    if (missing <= 0) break;
    floors[index] = (floors[index] ?? 0) + 1;
    missing -= 1;
  }
  return floors;
}

export interface DonutArc {
  /** Where the arc starts, as a share of the circle (0–1). */
  start: number;
  /** How much of the circle it covers (0–1). */
  share: number;
}

/** One arc per value, in order, covering the circle. Negative values count as 0. */
export function donutArcs(values: readonly number[]): DonutArc[] {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  let start = 0;
  return values.map((value) => {
    const share = total === 0 ? 0 : Math.max(0, value) / total;
    const arc = { start, share };
    start += share;
    return arc;
  });
}

export interface SparkPaths {
  /** The line through the points. */
  line: string;
  /** The same line closed down to the bottom edge, for the filled area. */
  area: string;
}

const round = (value: number): number => Math.round(value * 10) / 10;

/**
 * Line and area paths for a small trend chart of `width` × `height`. The lowest value
 * sits on the bottom edge and the highest at the top; a flat series sits in the middle.
 * Fewer than two points: empty paths.
 */
export function sparkPaths(points: readonly number[], width: number, height: number): SparkPaths {
  if (points.length < 2) return { line: '', area: '' };
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min;
  const step = width / (points.length - 1);
  const coords = points.map((value, index) => {
    const x = round(index * step);
    const y = round(span === 0 ? height / 2 : height - ((value - min) / span) * height);
    return `${String(x)},${String(y)}`;
  });
  const line = `M${coords.join(' L')}`;
  return { line, area: `${line} L${String(width)},${String(height)} L0,${String(height)} Z` };
}
