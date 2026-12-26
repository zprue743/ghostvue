import { at, isValidDomain, niceStep } from '@ghostvue/core/chart-parts'
import { type cellMessages } from './chart-model'
import type { GhostHeatmapLevel, GhostHeatmapMessages } from './ghost-heatmap'

/*
 * Framework-neutral model of GhostHeatmap (docs/components/heatmap-spec.md):
 * the levels that a range of numbers is divided into, and the default texts.
 */

/** More shades than this cannot be matched to a legend by eye. */
export const MAX_LEVELS = 5

/** Above this many cells, development logs a warning. */
export const MAX_CELLS = 2000

const isRising = (list: readonly number[]) =>
  list.every(
    (value, position) =>
      Number.isFinite(value) &&
      (position === 0 || value > at(list, position - 1)),
  )

/** Whether own thresholds can be used: one to four finite, rising numbers. */
export const isValidThresholds = (thresholds: readonly number[]) =>
  thresholds.length > 0 &&
  thresholds.length < MAX_LEVELS &&
  isRising(thresholds)

/**
 * The round ends of equal levels that cover `low` to `high`, with the smallest
 * step of 1, 2 or 5 times a power of ten that needs at most five of them.
 */
function evenEnds(low: number, high: number, integers: boolean): number[] {
  // Divided first: the range of two huge numbers can be more than the largest.
  const step = niceStep(high / MAX_LEVELS - low / MAX_LEVELS, integers)
  const covering = (size: number) => {
    const first = Math.floor(low / size + 1e-9)
    const count = Math.ceil(high / size - 1e-9) - first
    // 15 digits leave out the noise of `3 * 0.1`. Adding 0 turns -0 into 0.
    return Array.from(
      { length: count + 1 },
      (_, position) => Number(((first + position) * size).toPrecision(15)) + 0,
    )
  }
  const ends = covering(step)
  // Five steps can need six levels when neither end is round.
  return ends.length > MAX_LEVELS + 1
    ? covering(niceStep(step * 1.5, integers))
    : ends
}

export interface HeatmapScale {
  /** From the lowest. Empty when nothing is measured. */
  readonly levels: readonly GhostHeatmapLevel[]
  readonly lowest: number | undefined
  readonly highest: number | undefined
  readonly levelOf: (value: number) => GhostHeatmapLevel | undefined
}

/** The levels for the measured values (spec "Levels"). */
export function heatmapScale(
  values: readonly (readonly (number | undefined)[])[],
  domain: readonly [number, number] | undefined,
  thresholds: readonly number[] | undefined,
): HeatmapScale {
  const sorted = values
    .flat()
    .filter((value) => value !== undefined)
    .sort((a, b) => a - b)
  const lowest = sorted[0]
  const highest = sorted.at(-1)

  // Each level's lower end and the last one's upper end. `undefined` is open.
  let ends: readonly (number | undefined)[]
  if (lowest === undefined || highest === undefined) {
    ends = []
  } else if (thresholds && isValidThresholds(thresholds)) {
    ends = [undefined, ...thresholds, undefined]
  } else if (isValidDomain(domain)) {
    const [from, to] = domain
    ends = [
      lowest < from ? undefined : from,
      ...evenEnds(from, to, false).filter((end) => end > from && end < to),
      highest > to ? undefined : to,
    ]
  } else {
    // Whole numbers get whole ends, when that leaves two levels or more.
    const even = evenEnds(
      lowest,
      highest,
      highest - lowest > 1 && sorted.every(Number.isInteger),
    )
    // Equal values have one level. So do values without round ends that floating
    // point can tell apart.
    ends = even.length > 2 && isRising(even) ? even : [lowest, highest]
  }

  const levels = ends.slice(1).map((to, index): GhostHeatmapLevel => ({
    index,
    from: ends[index],
    to,
    includesTo: to !== undefined && index === ends.length - 2,
  }))
  return {
    levels,
    lowest,
    highest,
    // A value on an end belongs to the higher level.
    levelOf: (value) =>
      levels
        .filter(({ from }, index) => index === 0 || value >= (from ?? value))
        .at(-1),
  }
}

// ---- Messages --------------------------------------------------------------------------

/** "7 rows: Monday to Sunday." */
function countText(
  kind: string,
  entries: readonly { readonly label: string }[],
): string {
  const first = entries[0]?.label ?? ''
  const last = entries.at(-1)?.label ?? ''
  return entries.length === 1
    ? `1 ${kind}: ${first}.`
    : `${String(entries.length)} ${kind}s: ${first} to ${last}.`
}

/** The defaults that `cellMessages` does not have. */
export const defaultHeatmapMessages: Omit<
  GhostHeatmapMessages,
  keyof typeof cellMessages
> = {
  summary: ({ series, points, lowest, highest }) => {
    const range =
      lowest === undefined || highest === undefined
        ? ''
        : lowest === highest
          ? `Every value is ${lowest}. `
          : `Values from ${lowest} to ${highest}. `
    return `Heatmap, ${countText('row', series)} ${countText('column', points)} ${range}Use the arrow keys to inspect values.`
  },
  level: ({ from, to, includesTo }, fromText = '', toText = '') =>
    from === undefined
      ? `Under ${toText}`
      : to === undefined
        ? `${fromText} or more`
        : from === to
          ? fromText
          : `${fromText} to ${includesTo ? '' : 'under '}${toText}`,
  legendLabel: 'Scale',
}
