import { isValidDomain, linePath, seriesRuns } from '@ghostvue/core/chart-parts'
import type { GhostSparklineSummary } from './ghost-sparkline'

/*
 * Framework-neutral model of GhostSparkline
 * (docs/components/sparkline-spec.md). Gaps and paths are the line chart's, so
 * a missing week looks the same in both.
 */

/** Size of the drawing without CSS, and its coordinate system. */
export const SPARKLINE_WIDTH = 96
export const SPARKLINE_HEIGHT = 24

/** The measured value, or `undefined` for a missing or an invalid one. */
export function measuredValue(
  value: number | null | undefined,
): number | undefined {
  // Adding 0 turns -0, as in a negated count of 0, into 0.
  return Number.isFinite(value) ? Number(value) + 0 : undefined
}

/** One run of measured values: a line, or a dot for a run of one. */
export interface SparklineRun {
  readonly part: 'line' | 'point'
  readonly d: string
}

/**
 * The runs of the drawing. The domain is the given one, or the values'
 * extended to include 0; all zeros are drawn at the bottom.
 */
export function sparklineRuns(
  values: readonly (number | undefined)[],
  fixedDomain: readonly [number, number] | undefined,
  rtl: boolean,
): SparklineRun[] {
  let low = 0
  let high = 0
  if (isValidDomain(fixedDomain)) {
    ;[low, high] = fixedDomain
  } else {
    for (const value of values) {
      if (value === undefined) continue
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
  }
  // Halved first, because the difference of two huge values is not finite.
  const span = high / 2 - low / 2
  const last = values.length - 1

  const position = (index: number) => {
    // One position alone is in the middle, as in the line chart.
    const ratio = last > 0 ? index / last : 0.5
    const share = span > 0 ? ((values[index] ?? 0) / 2 - low / 2) / span : 0
    return {
      x: (rtl ? 1 - ratio : ratio) * SPARKLINE_WIDTH,
      y: (1 - Math.min(1, Math.max(0, share))) * SPARKLINE_HEIGHT,
    }
  }
  return seriesRuns(values).map((run) => {
    const points = run.map(position)
    // A path that ends where it starts: round caps make it a dot.
    return points.length > 1
      ? { part: 'line', d: linePath(points, false) }
      : { part: 'point', d: linePath([...points, ...points], false) }
  })
}

/** The facts of the summary, with values as text. */
export function summarizeSparkline(
  label: string,
  values: readonly (number | undefined)[],
  format: (value: number) => string,
): GhostSparklineSummary {
  const measured = values.filter((value) => value !== undefined)
  const text = (value: number | undefined) =>
    value === undefined ? undefined : format(value)
  // Not Math.min(...measured), whose argument count is limited.
  const extreme = (pick: (a: number, b: number) => number) =>
    text(
      measured.reduce<number | undefined>(
        (result, value) => (result === undefined ? value : pick(result, value)),
        undefined,
      ),
    )
  return {
    label,
    count: values.length,
    missing: values.length - measured.length,
    first: text(measured[0]),
    last: text(measured[measured.length - 1]),
    lowest: extreme(Math.min),
    highest: extreme(Math.max),
    endsMissing: values.length > 0 && values[values.length - 1] === undefined,
  }
}

/** The default summary. It names no direction and makes no judgment. */
export function defaultSparklineSummary(
  summary: GhostSparklineSummary,
): string {
  const { label, count, missing, first, last } = summary
  if (first === undefined) return `${label}: No data.`
  const facts =
    count - missing === 1
      ? [String(last)]
      : [
          `from ${first} to ${String(last)}`,
          `lowest ${String(summary.lowest)}`,
          `highest ${String(summary.highest)}`,
        ]
  if (missing > 0) {
    facts.push(`${String(missing)} of ${String(count)} values missing`)
    if (summary.endsMissing) facts.push('including the latest')
  }
  return `${label}: ${facts.join(', ')}.`
}
