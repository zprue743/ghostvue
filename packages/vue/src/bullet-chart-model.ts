import { roundSum } from './bar-chart-model'
import { niceStep } from './chart-model'
import {
  measuredTotal,
  partIssues,
  partValue,
  uniqueParts,
} from './chart-parts'
import type {
  GhostBulletChartMessages,
  GhostBulletChartProps,
  GhostBulletChartRange,
  GhostBulletChartSegment,
  GhostBulletChartTarget,
} from './ghost-bullet-chart'

/*
 * Framework-neutral model of GhostBulletChart
 * (docs/components/bullet-chart-spec.md). It turns the props into what is drawn
 * and what the table says, both in values on the scale from 0 to `max`.
 */

export const MAX_RANGES = 3

/** An automatic scale ends at a multiple of a round step, ten at most. */
const SCALE_STEPS = 10

export type BulletChartInput = Pick<
  GhostBulletChartProps,
  'segments' | 'target' | 'ranges' | 'max'
>

export type BulletChartComparison = 'remaining' | 'over' | 'reached'

export interface BulletChartPart {
  readonly segment: GhostBulletChartSegment
  readonly value: number | undefined
  /** Where it is drawn. Equal ends draw nothing. */
  readonly from: number
  readonly to: number
}

export interface BulletChartModel {
  /** One per key, in order. */
  readonly parts: readonly BulletChartPart[]
  /** `undefined` when nothing is measured. */
  readonly total: number | undefined
  readonly incomplete: boolean
  /** Something is measured, and no value is negative. */
  readonly drawable: boolean
  readonly max: number
  /** The total is above a given `max`. */
  readonly clipped: boolean
  readonly target: GhostBulletChartTarget | undefined
  /** Not set without a target or a total, or when a value is negative. */
  readonly comparison:
    | { readonly state: BulletChartComparison; readonly difference: number }
    | undefined
  readonly ranges: readonly {
    readonly range: GhostBulletChartRange
    readonly from: number
    readonly holdsTotal: boolean
  }[]
}

const isScaleValue = (value: number | undefined): value is number =>
  Number.isFinite(value) && Number(value) > 0

function isAscending(ranges: readonly GhostBulletChartRange[]): boolean {
  return ranges.every(({ to }, i) => i === 0 || to > (ranges[i - 1]?.to ?? 0))
}

/** The first round step at or above `top`. */
function scaleEnd(top: number, integers: boolean): number {
  const step = niceStep(top / SCALE_STEPS, integers)
  // The tolerance keeps a value that is on a step from getting one more.
  return roundSum(Math.ceil(top / step - 1e-9) * step)
}

export function bulletChartModel(input: BulletChartInput): BulletChartModel {
  const segments = uniqueParts(input.segments)
  const values = segments.map(partValue)
  const total = measuredTotal(values)
  // Lengths no longer add up to the total, so there is no bar to read it from.
  const readable = values.some((value = 0) => value < 0) ? undefined : total

  const target = Number.isFinite(input.target?.value) ? input.target : undefined
  const usable = (input.ranges ?? []).filter(({ to }) => isScaleValue(to))
  const ranges = isAscending(usable) ? usable.slice(0, MAX_RANGES) : []

  const amounts = [
    readable ?? 0,
    target?.value ?? 0,
    ranges[ranges.length - 1]?.to ?? 0,
  ]
  const max = isScaleValue(input.max)
    ? input.max
    : scaleEnd(Math.max(...amounts) || 1, amounts.every(Number.isInteger))

  let end = 0
  const parts = segments.map((segment, i): BulletChartPart => {
    const value = values[i]
    const from = Math.min(end, max)
    if (readable !== undefined) end = roundSum(end + (value ?? 0))
    return { segment, value, from, to: Math.min(end, max) }
  })

  const difference =
    target && readable !== undefined
      ? roundSum(readable - target.value)
      : undefined
  return {
    parts,
    total,
    incomplete: values.includes(undefined),
    drawable: readable !== undefined,
    max,
    clipped: readable !== undefined && readable > max,
    target,
    comparison:
      difference === undefined
        ? undefined
        : {
            state:
              difference === 0
                ? 'reached'
                : difference > 0
                  ? 'over'
                  : 'remaining',
            difference: Math.abs(difference),
          },
    ranges: ranges.map((range, i) => {
      const from = ranges[i - 1]?.to ?? 0
      return {
        range,
        from,
        // `to` is included, so a boundary belongs to the lower range.
        holdsTotal:
          readable !== undefined &&
          readable <= range.to &&
          (i === 0 || readable > from),
      }
    }),
  }
}

/** What the model leaves out of the props, for development warnings. */
export function bulletChartIssues(input: BulletChartInput): string[] {
  const issues = partIssues('segments', input.segments)
  const { target, max, ranges = [] } = input
  if (target && !Number.isFinite(target.value)) {
    issues.push(
      `target, because its value ${String(target.value)} is not a finite number`,
    )
  }
  if (max !== undefined && !isScaleValue(max)) {
    issues.push(`max, because ${String(max)} is not a finite number above 0`)
  }
  ranges.forEach(({ to }, i) => {
    if (isScaleValue(to)) return
    issues.push(
      `ranges[${String(i)}], because its end ${String(to)} is not a finite number above 0`,
    )
  })
  const usable = ranges.filter(({ to }) => isScaleValue(to))
  if (!isAscending(usable)) {
    issues.push('every range, because each must end above the one before it')
  } else if (usable.length > MAX_RANGES) {
    issues.push(`the ranges after the first ${String(MAX_RANGES)}`)
  }
  return issues
}

export const defaultBulletChartMessages: GhostBulletChartMessages = {
  noData: 'No data',
  partColumn: 'Part',
  valueColumn: 'Value',
  total: 'Total',
  incompleteTotal: (valueText) => `${valueText}, incomplete`,
  comparison: (target) => `Compared with ${target.label}`,
  remaining: (valueText) => `${valueText} remaining`,
  over: (valueText) => `${valueText} over`,
  reached: 'Reached',
  rangeText: (from, to, holdsTotal) =>
    `${from} to ${to}${holdsTotal ? ', total is here' : ''}`,
  beyondScale: (valueText, maxText) =>
    `${valueText}, beyond the scale of ${maxText}`,
  empty: 'No data to chart',
}
