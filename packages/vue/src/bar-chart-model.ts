import {
  CELL_BOX,
  defaultBarChartGeometry,
  type BarChartFrame,
  type BarChartGeometry,
  type BarChartSegment,
  type BarChartSegments,
  type BarChartSpan,
  type ChartSlot,
} from '@ghostvue/core/chart-parts'

import {
  cellMessages,
  extendSharedMessages,
  readLengths,
  summaryText,
} from './chart-model'
import type { BarChartMessages } from './ghost-bar-chart'

/*
 * What GhostBarChart needs besides its layout (docs/components/bar-chart-spec.md):
 * the sizes that a stylesheet sets, the pointer rules and the texts. The layout is
 * in `@ghostvue/core/chart`. Pointer inspection reads one point's segments.
 */

export const GEOMETRY_PROPERTIES: Readonly<
  Record<Exclude<keyof BarChartGeometry, 'textScale'>, string>
> = {
  pointAxisSize: '--ghost-bar-chart-point-axis-size',
  valueAxisSize: '--ghost-bar-chart-value-axis-size',
  tickSpacing: '--ghost-bar-chart-tick-spacing',
  barMaxSize: '--ghost-bar-chart-bar-max-size',
  readoutBandHeight: '--ghost-bar-chart-readout-band-height',
  referenceLabelSize: '--ghost-bar-chart-reference-label-size',
}

/** Reads the geometry properties; see `readLengths`. */
export function readBarChartGeometry(
  read: (property: string) => string,
  textScale: number,
  rem: number,
): BarChartGeometry {
  return readLengths(
    GEOMETRY_PROPERTIES,
    defaultBarChartGeometry(textScale),
    read,
    rem,
  )
}

// ---- Pointer resolution ----------------------------------------------------------------

function inSpan(
  span: BarChartSpan,
  position: { readonly value: number; readonly point: number },
): boolean {
  return (
    position.value >= span.valueStart &&
    position.value <= span.valueStart + span.valueSize &&
    position.point >= span.pointStart &&
    position.point <= span.pointStart + span.pointSize
  )
}

/** Series whose value is smallest; ties go to the earlier series. */
function nearestSeries(
  segments: readonly (BarChartSegment | undefined)[],
  distance: (segment: BarChartSegment) => number | undefined,
): number | undefined {
  let best: number | undefined
  let bestDistance = Infinity
  segments.forEach((segment, seriesIndex) => {
    const value = segment && distance(segment)
    if (value === undefined || value >= bestDistance) return
    best = seriesIndex
    bestDistance = value
  })
  return best
}

/**
 * Inspection rule: the point whose band is nearest; there, the segment that
 * contains the pointer along the value axis, else the nearest one with length.
 * A segment without length is chosen only when the point has no other. Side by
 * side, the slot under the pointer decides, also when its value is missing.
 */
export function inspectBarAt(
  frame: BarChartFrame,
  segments: BarChartSegments,
  x: number,
  y: number,
): ChartSlot {
  const position = frame.locate(x, y)
  const pointIndex =
    frame.space > 0
      ? Math.min(
          frame.pointCount - 1,
          Math.max(0, Math.floor(position.point / frame.space)),
        )
      : 0
  if (frame.slots > 1) {
    const slot =
      (position.point - frame.barCenter(pointIndex, 0)) / frame.slotSize
    return {
      seriesIndex: Math.min(frame.slots - 1, Math.max(0, Math.round(slot))),
      pointIndex,
    }
  }
  const atPoint = segments[pointIndex] ?? []
  const distance = (segment: BarChartSegment) =>
    Math.max(
      0,
      segment.start - position.value,
      position.value - segment.start - segment.length,
    )
  const seriesIndex =
    nearestSeries(atPoint, (segment) =>
      segment.length > 0 ? distance(segment) : undefined,
    ) ??
    nearestSeries(atPoint, distance) ??
    0
  return { seriesIndex, pointIndex }
}

/**
 * Press resolution (spec "Pointer and touch"). A mouse or pen takes the
 * inspected value. A tap also keeps the focused value inside its cell box, and
 * reaches segments shorter than a target through theirs. A focused missing
 * value keeps a press at its own point when nothing is measured there.
 */
export function resolveBarPress(
  frame: BarChartFrame,
  segments: BarChartSegments,
  x: number,
  y: number,
  focused: ChartSlot | undefined,
  touch: boolean,
): ChartSlot & { readonly inside: boolean; readonly onFocused: boolean } {
  const position = frame.locate(x, y)
  const focusedSegment =
    focused && segments[focused.pointIndex]?.[focused.seriesIndex]
  if (touch && focusedSegment && inSpan(focusedSegment.cell, position)) {
    return { ...focused, inside: true, onFocused: true }
  }
  const inspected = inspectBarAt(frame, segments, x, y)
  const atPoint = segments[inspected.pointIndex] ?? []
  if (frame.slots === 1 && atPoint.every((segment) => segment === undefined)) {
    const keeps = focused?.pointIndex === inspected.pointIndex
    return { ...(keeps ? focused : inspected), inside: false, onFocused: keeps }
  }
  const thin =
    touch && frame.slots === 1
      ? nearestSeries(atPoint, (segment) =>
          segment.length > 0 &&
          segment.length < CELL_BOX &&
          inSpan(segment.cell, position)
            ? Math.abs(position.value - segment.start - segment.length / 2)
            : undefined,
        )
      : undefined
  const slot = { ...inspected, seriesIndex: thin ?? inspected.seriesIndex }
  const segment = atPoint[slot.seriesIndex]
  return {
    ...slot,
    inside: segment !== undefined && inSpan(segment.cell, position),
    // A tap inside the focused cell's box is answered above; a missing value has
    // no box, so its slot counts.
    onFocused:
      (!touch || !segment) &&
      focused?.seriesIndex === slot.seriesIndex &&
      focused.pointIndex === slot.pointIndex,
  }
}

// ---- Messages --------------------------------------------------------------------------

export const defaultBarChartMessages: BarChartMessages =
  /* @__PURE__ */ extendSharedMessages<
    Pick<
      BarChartMessages,
      | 'cellName'
      | 'incompleteTotal'
      | 'summary'
      | 'total'
      | 'valueWithShare'
      | 'valueWithoutShare'
    >
  >({
    cellName: (observation, valueText, total) => {
      const name = cellMessages.cellName(observation, valueText)
      // A point with nothing measured already says "No data".
      return total?.value === undefined ? name : `${name}, total ${total.text}`
    },
    summary: ({ series, points, layout = 'stacked' }) => {
      const kind = {
        stacked: 'Stacked bar chart',
        grouped: 'Grouped bar chart',
        percent: 'Percent bar chart',
      }[layout]
      return summaryText(
        series.length > 1 || layout === 'percent' ? kind : 'Bar chart',
        series,
        points,
      )
    },
    total: 'Total',
    incompleteTotal: (valueText) => `${valueText}, incomplete`,
    valueWithShare: (valueText, shareText) => `${valueText} (${shareText})`,
    valueWithoutShare: (valueText) => `${valueText}, no share`,
  })

/** Merges overrides over the English defaults. */
export function resolveBarChartMessages(
  overrides: Partial<BarChartMessages> | undefined,
): BarChartMessages {
  return { ...defaultBarChartMessages, ...overrides }
}
