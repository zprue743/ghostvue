import { shareValues } from '@ghostvue/core/chart-parts'
import { measuredTotal, partValue, uniqueParts } from './chart-parts'
import type {
  GhostPieChartMessages,
  GhostPieChartShape,
  GhostPieChartSlice,
} from './ghost-pie-chart'

/*
 * Framework-neutral model of GhostPieChart (docs/components/pie-chart-spec.md):
 * the shares of the slices, and their outlines in a drawing of fixed size.
 */

/** Width and height of the drawing's `viewBox`. */
export const PIE_SIZE = 200
/** Just outside the slices. */
export const PIE_OUTLINE_RADIUS = 99
const RADIUS = 95.5
const HOLE_RADIUS = 58
/** Half of what lies between two slices: 1 for the gap, and their strokes. */
const EDGE_INSET = 1

export interface PieChartPart {
  readonly slice: GhostPieChartSlice
  readonly value: number | undefined
  readonly share: number | undefined
  /** Where it starts and ends, from 0 to 1, clockwise from the top. */
  readonly from: number
  readonly to: number
}

export interface PieChartModel {
  /** One per key, in order. */
  readonly parts: readonly PieChartPart[]
  /** `undefined` when nothing is measured. */
  readonly total: number | undefined
  readonly incomplete: boolean
}

export function pieChartModel(
  slices: readonly GhostPieChartSlice[],
): PieChartModel {
  const parts = uniqueParts(slices)
  const values = parts.map(partValue)
  const shares = shareValues(values)
  let end = 0
  return {
    parts: parts.map((slice, i) => {
      const from = end
      end = Math.min(1, end + (shares?.[i] ?? 0))
      return { slice, value: values[i], share: shares?.[i], from, to: end }
    }),
    total: measuredTotal(values),
    incomplete: values.includes(undefined),
  }
}

/** A point at a share of the circle, clockwise from the top. */
function point(radius: number, turn: number): string {
  const angle = turn * 2 * Math.PI
  const x = PIE_SIZE / 2 + radius * Math.sin(angle)
  const y = PIE_SIZE / 2 - radius * Math.cos(angle)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}

const arc = (radius: number, large: boolean, sweep: 0 | 1, end: string) =>
  `A ${String(radius)} ${String(radius)} 0 ${large ? '1' : '0'} ${String(sweep)} ${end}`

const circle = (radius: number) =>
  `M ${point(radius, 0)} ${arc(radius, false, 1, point(radius, 0.5))} ${arc(radius, false, 1, point(radius, 1))} Z`

/** The outline of a slice, with straight gaps to its neighbors. */
export function slicePath(
  from: number,
  to: number,
  shape: GhostPieChartShape,
): string {
  const width = to - from
  const donut = shape === 'donut'
  if (width > 1 - 1e-9) {
    // Drawn with `fill-rule="evenodd"`, so the inner circle is a hole.
    return donut ? `${circle(RADIUS)} ${circle(HOLE_RADIUS)}` : circle(RADIUS)
  }
  // The edges move by the same distance at every radius, so the gap is as wide
  // inside as outside. A slice that has no room for that becomes a line.
  const inset = (radius: number) =>
    Math.min(width / 2, Math.asin(EDGE_INSET / radius) / (2 * Math.PI))
  const edge = (radius: number) => {
    const shift = inset(radius)
    return {
      start: point(radius, from + shift),
      end: point(radius, to - shift),
      large: width - 2 * shift > 0.5,
    }
  }
  const outer = edge(RADIUS)
  const path = `M ${outer.start} ${arc(RADIUS, outer.large, 1, outer.end)}`
  if (donut) {
    const inner = edge(HOLE_RADIUS)
    return `${path} L ${inner.end} ${arc(HOLE_RADIUS, inner.large, 0, inner.start)} Z`
  }
  // Where the two moved edges meet. From half a circle on, at the inset.
  const tip = EDGE_INSET / Math.sin(Math.min(width, 0.5) * Math.PI)
  return `${path} L ${point(Math.min(tip, RADIUS * 0.75), from + width / 2)} Z`
}

export const defaultPieChartMessages: GhostPieChartMessages = {
  noData: 'No data',
  noShare: 'No share',
  partColumn: 'Part',
  valueColumn: 'Value',
  shareColumn: 'Share',
  total: 'Total',
  incompleteTotal: (valueText) => `${valueText}, incomplete`,
  empty: 'No data to chart',
}
