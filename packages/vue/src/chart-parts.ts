import {
  patternTile,
  roundSum,
  seriesPattern,
} from '@ghostvue/core/chart-parts'
import type { BarChartPattern } from './ghost-bar-chart'

/*
 * What GhostBulletChart and GhostPieChart share: one amount made of parts, each
 * with its own fill and a row in the table.
 */

export interface ChartPart {
  readonly key: string
  readonly value: number | null | undefined
  readonly pattern?: BarChartPattern
}

/** The first part of each key, in order. */
export function uniqueParts<T extends ChartPart>(parts: readonly T[]): T[] {
  const byKey = new Map<string, T>()
  for (const part of parts) {
    if (!byKey.has(part.key)) byKey.set(part.key, part)
  }
  return [...byKey.values()]
}

/** The measured value, or `undefined` for a missing or an invalid one. */
export function partValue({ value }: ChartPart): number | undefined {
  // Adding 0 turns -0, as in a negated count of 0, into 0.
  return Number.isFinite(value) ? Number(value) + 0 : undefined
}

/** The sum of the measured values, or `undefined` when nothing is measured. */
export function measuredTotal(
  values: readonly (number | undefined)[],
): number | undefined {
  const measured = values.filter((value) => value !== undefined)
  return measured.length > 0
    ? roundSum(measured.reduce((sum, value) => sum + value, 0))
    : undefined
}

/** The parts that a chart leaves out, for development warnings. */
export function partIssues(name: string, parts: readonly ChartPart[]) {
  const keys = new Set<string>()
  return parts.flatMap(({ key, value }, i) => {
    const item = `${name}[${String(i)}]`
    if (keys.has(key)) {
      return [`${item}, because an earlier one has the key "${key}"`]
    }
    keys.add(key)
    return value == null || Number.isFinite(value)
      ? []
      : [
          `the value of ${item}, because ${String(value)} is not a finite number`,
        ]
  })
}

/** The fill of a part in the drawing and in its sample, which defines it. */
export function partFill(part: ChartPart, index: number, baseId: string) {
  const pattern = seriesPattern(part, index)
  const tile = patternTile(pattern)
  const patternId = `${baseId}-pattern-${String(index)}`
  return {
    attrs: { 'data-series-index': index, 'data-pattern': pattern },
    tile,
    patternId,
    paint: tile ? `url(#${patternId})` : 'currentColor',
  }
}
