<script
  setup
  lang="ts"
  generic="TSeries extends LineChartSeries, TPoint extends LineChartPoint"
>
import {
  computed,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import { asMeasured, percent, slotKey, type ChartIndex } from './chart-model'
import { logGhostCode } from './dev-codes'
import { useConfigMessages } from './ghost-config-provider'
import type {
  GhostLineChartEmits,
  GhostLineChartProps,
  GhostLineChartSlots,
  LineChartDash,
  LineChartExposed,
  LineChartMarker,
  LineChartObservation,
  LineChartPoint,
  LineChartReadoutRow,
  LineChartSeries,
} from './ghost-line-chart'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import {
  DASH_ARRAY,
  DEFAULT_GEOMETRY,
  DIRECT_LABEL_LINE_HEIGHT,
  MARKER_BOX,
  REFERENCE_LABEL_GAP,
  computeYScale,
  createFrame,
  indexLineChart,
  insideMarkerBox,
  inspectAt,
  isOpenMarker,
  isValidDomain,
  keepReferenceBands,
  keepReferenceLines,
  layoutReferenceLines,
  layoutReferencePoints,
  linePath,
  markerPath,
  observationAt,
  pathData,
  placeDirectLabels,
  pointRatios,
  px,
  readGeometry,
  resolveLineChartMessages,
  resolvePress,
  seriesCues,
  seriesRuns,
  xTickIndices,
  type LineChartGeometry,
} from './line-chart-model'
import {
  useChartInteraction,
  useChartMeasurement,
  useChartValues,
  useChartValuesTable,
  warnAboutChartData,
} from './use-chart-interaction'
import { useChartLegend } from './use-chart-legend'
import { useGhostId } from './use-ghost-id'

/*
 * Headless GhostLineChart (docs/components/line-chart-spec.md). The drawing
 * is a decorative, `aria-hidden` native SVG; interaction and semantics live
 * in a positioned HTML grid layer over it, with series as rows and points as
 * cells (spec L3). The grid holds one roving Tab stop. Cells have no
 * listeners: pointer, click and key handling is delegated to the grid.
 *
 * Every pixel coordinate comes from one layout per data or size change. HTML
 * boxes are positioned in percentages of that layout and the SVG scales
 * with `preserveAspectRatio="none"`, so the server layout at `initialSize`
 * scales into the real box until the first measurement replaces it.
 *
 * Native attributes, `class` and `style` fall through to the root.
 */

const props = withDefaults(
  defineProps<
    GhostLineChartProps<TSeries, TPoint> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    xLabel: undefined,
    yLabel: undefined,
    yDomain: undefined,
    pointPosition: undefined,
    curve: 'linear',
    area: false,
    referenceLines: () => [],
    referenceBands: () => [],
    referencePoints: () => [],
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    activatable: false,
    openedPoint: undefined,
    directLabels: 'auto',
    narrowBelow: 480,
    valuesTable: 'toggle',
    valuesTableOpen: undefined,
    initialSize: () => ({ width: 640, height: 320 }),
    interactiveLegend: false,
    hiddenSeries: undefined,
    defaultHiddenSeries: () => [],
    linkedPoint: undefined,
    messages: undefined,
  },
)

const configMessages = useConfigMessages('lineChart', () => props.messages)

const emit = defineEmits<GhostLineChartEmits<TSeries, TPoint>>()

defineSlots<GhostLineChartSlots<TSeries, TPoint>>()

const baseId = useGhostId('ghost-line-chart')
const summaryId = computed(() => `${baseId.value}-summary`)
const tableId = computed(() => `${baseId.value}-table`)

const plotRef = useTemplateRef<HTMLElement>('plot')
const gridRef = useTemplateRef<HTMLElement>('grid')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const emptyRef = useTemplateRef<HTMLElement>('empty')
const toggleRef = useTemplateRef<HTMLElement>('toggle')
const rootRef = useTemplateRef<HTMLElement>('root')
const bandRef = useTemplateRef<HTMLElement>('band')

const text = computed(() => resolveLineChartMessages(configMessages.value))

// ---- Data ------------------------------------------------------------------------------

const fullIndex = computed<ChartIndex<TSeries, TPoint>>(() =>
  indexLineChart<TSeries, TPoint>(props.series, props.points),
)
const isEmpty = computed(
  () =>
    fullIndex.value.series.length === 0 || fullIndex.value.points.length === 0,
)
const {
  index,
  hiddenSeries: hiddenEntries,
  allHidden,
  dimmed,
  itemAttributes,
  toolbarListeners,
} = useChartLegend<TSeries, TPoint>({
  all: fullIndex,
  interactive: () => props.interactiveLegend,
  hidden: () => props.hiddenSeries,
  defaultHidden: props.defaultHiddenSeries,
  onChange: (hidden) => {
    emit('update:hiddenSeries', hidden)
  },
  dir: () => dir.value,
})
/* Shown in place of the grid, and announced when focus goes there. */
const emptyText = computed(() =>
  allHidden.value ? text.value.allHidden : text.value.empty,
)

/* Apart from the layout, so a resize does not call the application again. */
const placement = computed(() =>
  props.pointPosition
    ? pointRatios(fullIndex.value.points, props.pointPosition)
    : {},
)

const { formatMeasured, formatNumber, isActivatable } = useChartValues(props)

const referenceLines = computed(() => keepReferenceLines(props.referenceLines))
const referenceBands = computed(() => keepReferenceBands(props.referenceBands))
const referencePoints = computed(() => {
  const { points, pointPosition } = index.value
  return props.referencePoints.flatMap((mark) => {
    const pointIndex = pointPosition.get(mark.pointKey) ?? -1
    const point = points[pointIndex]
    return point && mark.label.trim() !== ''
      ? [{ mark, label: mark.label, point, pointIndex }]
      : []
  })
})

// ---- Size, geometry and direction ------------------------------------------------------

const { size, geometry, dir, measure } = useChartMeasurement({
  elements: { root: rootRef, plot: plotRef },
  dir: () => props.dir,
  initialSize: props.initialSize,
  defaultGeometry: DEFAULT_GEOMETRY,
  readGeometry,
})

const layoutMode = computed(() =>
  size.value.width < props.narrowBelow ? 'narrow' : 'wide',
)
// A stylesheet can size labels per `data-layout`, which no resize would report.
watch(layoutMode, measure, { flush: 'post' })
const showDirectLabels = computed(
  () =>
    props.directLabels === 'always' ||
    (props.directLabels === 'auto' && layoutMode.value === 'wide'),
)

/* Room for the axis titles, added to the axis areas when a title is set. */
const TITLE_SIZE = 16

const frame = computed(() => {
  const base = geometry.value
  const titleSize = TITLE_SIZE * base.textScale
  const withTitles: LineChartGeometry = {
    ...base,
    yAxisWidth: base.yAxisWidth + (props.yLabel ? titleSize : 0),
    xAxisHeight: base.xAxisHeight + (props.xLabel ? titleSize : 0),
  }
  const { width, height } = size.value
  const regionHeight = Math.max(
    0,
    height - withTitles.readoutBandHeight - withTitles.xAxisHeight,
  )
  const scale = computeYScale(
    index.value.values,
    props.yDomain,
    regionHeight,
    [
      ...referenceLines.value,
      ...referenceBands.value.flatMap(({ from, to }) => [
        { value: from },
        { value: to },
      ]),
    ],
    base.textScale,
  )
  const layout = createFrame({
    width,
    height,
    geometry: withTitles,
    dir: dir.value,
    directLabels: showDirectLabels.value,
    pointCount: index.value.points.length,
    ratios: placement.value.ratios,
    domain: scale.domain,
  })
  return { layout, scale, geometry: withTitles }
})

/* Marker centers and clip flags, `[series][point]`. */
const markers = computed(() => {
  const { layout } = frame.value
  return index.value.values.map((row) =>
    row.map((value, pointIndex) => {
      if (value === undefined) return undefined
      const { y, clipped } = layout.y(value)
      return { x: layout.x(pointIndex), y, clipped }
    }),
  )
})

// ---- Rows and cells (one pass per data or layout change) -------------------------------

interface CellModel {
  readonly key: string
  readonly pointKey: string
  readonly observation: LineChartObservation<TSeries, TPoint>
  readonly valueText: string
  readonly name: string
  readonly activatable: boolean
  readonly style: Record<string, string>
}

interface RowModel {
  readonly key: string
  readonly series: TSeries
  /** Position in the full list, which decides the cues. */
  readonly seriesIndex: number
  /** Position among the shown series, as in `index`. */
  readonly rowIndex: number
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
  readonly cells: readonly CellModel[]
}

const rows = computed<RowModel[]>(() => {
  const idx = index.value
  const { layout } = frame.value
  const { region } = layout
  const centers = markers.value
  const messages = text.value
  return idx.series.map((series, rowIndex) => {
    const seriesIndex = fullIndex.value.seriesPosition.get(series.key) ?? 0
    const cues = seriesCues(series, seriesIndex)
    const cells = idx.points.map((point, pointIndex): CellModel => {
      const observation = observationAt(idx, rowIndex, pointIndex)
      const measured = asMeasured(observation)
      const valueText = measured ? formatMeasured(measured) : messages.noData
      const center = centers[rowIndex]?.[pointIndex]
      const box = center
        ? {
            left: center.x - MARKER_BOX / 2,
            top: center.y - MARKER_BOX / 2,
            width: MARKER_BOX,
            height: MARKER_BOX,
          }
        : {
            ...layout.column(pointIndex),
            top: region.top,
            height: region.height,
          }
      return {
        key: slotKey(series.key, point.key),
        pointKey: point.key,
        observation,
        valueText,
        name: messages.cellName(observation, valueText),
        activatable: measured !== undefined && isActivatable(measured),
        style: {
          left: percent(box.left - region.left, region.width),
          top: percent(box.top - region.top, region.height),
          width: percent(box.width, region.width),
          height: percent(box.height, region.height),
        },
      }
    })
    return {
      key: series.key,
      series,
      seriesIndex,
      rowIndex,
      marker: cues.marker,
      dash: cues.dash,
      cells,
    }
  })
})

const anyActivatable = computed(() =>
  rows.value.some((row) => row.cells.some((cell) => cell.activatable)),
)

/* The drawing is aria-hidden, so this is the only text the lines have. */
const referenceTexts = computed(() => {
  const messages = text.value
  const lines = referenceLines.value.map((line) => ({
    line,
    valueText: formatNumber(line.value),
  }))
  const bands = referenceBands.value.map((band) => ({
    band,
    fromText: formatNumber(band.from),
    toText: formatNumber(band.to),
  }))
  const marks = referencePoints.value
  return [
    lines.length > 0 && {
      part: 'lines',
      text: messages.referenceLineSummary(lines),
    },
    bands.length > 0 && {
      part: 'bands',
      text: messages.referenceBandSummary(bands),
    },
    marks.length > 0 && {
      part: 'points',
      text: messages.referencePointSummary(marks),
    },
  ].filter((entry) => entry !== false)
})

const summaryText = computed(() =>
  [
    // With every series hidden, the text in place of the grid says so.
    ...(allHidden.value
      ? []
      : [
          text.value.summary({
            series: index.value.series,
            points: index.value.points,
          }),
          anyActivatable.value && text.value.activateHint,
          ...referenceTexts.value.map((entry) => entry.text),
        ]),
    hiddenEntries.value.length > 0 &&
      text.value.hiddenSummary(hiddenEntries.value),
  ]
    .filter(Boolean)
    .join(' '),
)

const legend = computed(() =>
  fullIndex.value.series.map((series, seriesIndex) => ({
    ...seriesCues(series, seriesIndex),
    series,
    seriesIndex,
  })),
)

const openedKey = computed(() =>
  props.openedPoint
    ? slotKey(props.openedPoint.seriesKey, props.openedPoint.pointKey)
    : undefined,
)

// ---- Drawing ---------------------------------------------------------------------------

/* Widths of the drawn labels of the marked points, which decide their side and
 * line. Empty on the server and in the first render. */
const markWidths = shallowRef<readonly number[]>([])

function measureMarks(): void {
  const labels =
    plotRef.value?.querySelectorAll<SVGTextElement>(
      '[data-part="reference-point-label"]',
    ) ?? []
  const widths = Array.from(labels, (label) =>
    // Not in a test DOM. Unlike a box on the page, free of any transform.
    'getComputedTextLength' in label ? label.getComputedTextLength() : 0,
  )
  if (String(widths) !== String(markWidths.value)) markWidths.value = widths
}

onMounted(measureMarks)
watch([referencePoints, size, geometry], measureMarks, { flush: 'post' })

const drawing = computed(() => {
  const {
    layout,
    scale,
    geometry: { tickSpacing, textScale },
  } = frame.value
  const { region } = layout
  const lineHeight = DIRECT_LABEL_LINE_HEIGHT * textScale
  const titleInset = 10 * textScale
  const idx = index.value
  const centers = markers.value
  const rtl = layout.dir === 'rtl'
  const regionRight = region.left + region.width
  const regionBottom = region.top + region.height

  const yTicks = scale.ticks.map((value) => ({
    key: String(value),
    y: px(layout.y(value).y),
    text: formatNumber(value),
  }))
  const xTicks = xTickIndices(layout, idx.points.length, tickSpacing).flatMap(
    (pointIndex) => {
      const point = idx.points[pointIndex]
      return point
        ? [{ key: point.key, x: px(layout.x(pointIndex)), text: point.label }]
        : []
    },
  )

  const [low, high] = scale.domain
  const hasZero = low <= 0 && high >= 0
  const baselineY = px(layout.y(hasZero ? 0 : low).y)

  const series = rows.value.map((row) => {
    const runs = seriesRuns(idx.values[row.rowIndex] ?? [])
    const lines: string[] = []
    const areas: string[] = []
    for (const run of runs) {
      const ends = run.flatMap(
        (pointIndex) => centers[row.rowIndex]?.[pointIndex] ?? [],
      )
      const [first, second] = ends
      if (!first || !second) continue
      const line = linePath(ends, props.curve === 'step')
      lines.push(line)
      // The line already ends at the last point: down to zero, and back.
      if (props.area && hasZero)
        areas.push(`${line} ${pathData('V', baselineY, 'H', first.x, 'Z')}`)
    }
    const isolated = new Set(
      runs.filter((run) => run.length === 1).map((run) => run[0]),
    )
    const points = row.cells.flatMap((cell, pointIndex) => {
      const center = centers[row.rowIndex]?.[pointIndex]
      if (!center) return []
      return [
        {
          key: cell.pointKey,
          d: markerPath(row.marker, center.x, center.y),
          activatable: cell.activatable,
          isolated: isolated.has(pointIndex),
          clipped: center.clipped,
        },
      ]
    })
    return {
      ...row,
      dashArray: DASH_ARRAY[row.dash],
      open: isOpenMarker(row.marker),
      lines,
      areas,
      points,
    }
  })

  const labelInputs = showDirectLabels.value
    ? rows.value.flatMap((row) => {
        const rowCenters = centers[row.rowIndex] ?? []
        for (let p = rowCenters.length - 1; p >= 0; p--) {
          const center = rowCenters[p]
          if (center) return [{ ...row, x: center.x, y: center.y }]
        }
        return []
      })
    : []
  const references = layoutReferenceLines(
    referenceLines.value,
    scale,
    layout,
    referenceBands.value,
    lineHeight,
  )

  const placed = placeDirectLabels(
    labelInputs,
    lineHeight,
    region.top,
    regionBottom,
  )
  const directLabels = labelInputs.map((label) => ({
    ...label,
    x: px(rtl ? label.x - 8 : label.x + 8),
    y: px(placed.get(label.seriesIndex) ?? label.y),
  }))

  return {
    viewBox: pathData(0, 0, layout.width, layout.height),
    region,
    regionRight,
    regionBottom,
    yTickX: px(rtl ? regionRight + 6 : region.left - 6),
    yTickAnchor: rtl ? 'start' : 'end',
    yTicks,
    xTickY: px(regionBottom + 16 * textScale),
    xTicks,
    baselineY,
    yTitle: props.yLabel
      ? {
          x: px(rtl ? layout.width - titleInset : titleInset),
          y: px(region.top + region.height / 2),
          rotate: rtl ? 90 : -90,
        }
      : undefined,
    xTitle: props.xLabel
      ? {
          x: px(region.left + region.width / 2),
          y: px(regionBottom + (16 + TITLE_SIZE) * textScale),
        }
      : undefined,
    labelAnchor: rtl ? 'end' : 'start',
    references: references.filter(({ band }) => !band),
    bands: references.flatMap(({ band, ...rest }) =>
      band ? [{ ...rest, ...band }] : [],
    ),
    marks: layoutReferencePoints(
      referencePoints.value,
      markWidths.value,
      layout,
      lineHeight,
    ),
    referenceLabelX: px(
      rtl
        ? regionRight - REFERENCE_LABEL_GAP
        : region.left + REFERENCE_LABEL_GAP,
    ),
    series,
    directLabels,
  }
})

const gridStyle = computed((): CSSProperties => {
  const { region, width, height } = frame.value.layout
  return {
    position: 'absolute',
    left: percent(region.left, width),
    top: percent(region.top, height),
    width: percent(region.width, width),
    height: percent(region.height, height),
    touchAction: 'pan-y',
  }
})

const bandStyle = computed((): CSSProperties => {
  const { region, height } = frame.value.layout
  return {
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: percent(region.top, height),
  }
})

// ---- Interaction -----------------------------------------------------------------------

const {
  tabStopKey,
  focusVisibleKey,
  cellRef,
  tableButtonRef,
  statusMessage,
  pressActivates,
  inspected,
  inspectedKey,
  readoutVisible,
  gridListeners,
  onAreaPointerleave,
  onTableButtonClick,
  focusPoint,
  focusPlot,
} = useChartInteraction<TSeries, TPoint>({
  index,
  dir,
  elements: {
    plot: plotRef,
    grid: gridRef,
    readout: readoutRef,
    empty: emptyRef,
    tableToggle: toggleRef,
  },
  layoutSize: () => frame.value.layout,
  inspectAt: (x, y) => inspectAt(frame.value.layout, markers.value, x, y),
  resolvePress: (x, y, focused) => {
    const { layout } = frame.value
    const resolved = resolvePress(layout, markers.value, x, y, focused)
    return {
      ...resolved,
      inside: insideMarkerBox(markers.value, resolved, x, y),
      onFocused: resolved.rule !== 3,
    }
  },
  isActivatable,
  messages: () => ({ ...text.value, empty: emptyText.value }),
  onActivate: (activation) => {
    emit('activate', activation)
  },
  linkedPoint: () => props.linkedPoint,
  onInspect: (ref) => {
    emit('inspect', ref)
  },
  // The readout band sits directly above the grid, so a pointer can move onto it.
  keepsInspection: (target) =>
    (gridRef.value?.contains(target) ?? false) ||
    (bandRef.value?.contains(target) ?? false),
})

// ---- Readout ---------------------------------------------------------------------------

const readout = computed(() => {
  const slot = inspected.value
  if (!slot) return undefined
  const idx = index.value
  const point = idx.points[slot.pointIndex]
  const active = idx.series[slot.seriesIndex]
  if (!point || !active) return undefined
  const readoutRows: LineChartReadoutRow<TSeries>[] = rows.value.map((row) => {
    const cell = row.cells[slot.pointIndex]
    return {
      series: row.series,
      seriesIndex: row.seriesIndex,
      value: cell?.observation.value,
      text: cell?.valueText ?? text.value.noData,
      marker: row.marker,
      dash: row.dash,
    }
  })
  const { layout } = frame.value
  const x = layout.x(slot.pointIndex)
  const fraction = layout.width > 0 ? x / layout.width : 0
  const logical = layout.dir === 'rtl' ? 1 - fraction : fraction
  return {
    point,
    rows: readoutRows,
    activeSeriesKey: active.key,
    guideX: px(x),
    side: logical <= 0.5 ? 'start' : 'end',
    style: { '--ghost-line-chart-readout-x': percent(x, layout.width) },
  }
})

// ---- Values table ----------------------------------------------------------------------

const { tableOpen, tableShown, toggleTable } = useChartValuesTable({
  mode: () => props.valuesTable,
  open: () => props.valuesTableOpen,
  onChange: (open) => {
    emit('update:valuesTableOpen', open)
  },
})

const tableRows = computed(() =>
  index.value.points.map((point, pointIndex) => ({
    key: point.key,
    point,
    cells: rows.value.flatMap((row) => {
      const cell = row.cells[pointIndex]
      if (!cell) return []
      return [
        {
          key: row.key,
          cell,
          context: text.value.tableButtonContext(cell.observation),
        },
      ]
    }),
  })),
)

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  warnAboutChartData({
    codes: {
      duplicateKey: 'GHOST112',
      duplicateValue: 'GHOST113',
      droppedValue: 'GHOST114',
      outsideDomain: 'GHOST115',
      invalidDomain: 'GHOST116',
    },
    index,
    domain: () => props.yDomain,
    isUsableDomain: isValidDomain,
    isOutside: (_slot, value, [low, high]) => value < low || value > high,
  })
  watch(
    () => placement.value.invalid?.key,
    (key) => {
      if (key !== undefined) logGhostCode('GHOST119', { key })
    },
    { immediate: true },
  )
  watch(
    [() => props.area, () => props.yDomain],
    ([area, domain]) => {
      if (!area || !isValidDomain(domain)) return
      const [low, high] = domain
      if (low > 0 || high < 0)
        logGhostCode('GHOST120', { low: String(low), high: String(high) })
    },
    { immediate: true },
  )
  watch(
    () => props.referenceLines,
    (lines) => {
      lines.forEach((line, position) => {
        if (keepReferenceLines([line]).length > 0) return
        logGhostCode('GHOST117', {
          position: String(position),
          problem: Number.isFinite(line.value)
            ? 'an empty label'
            : `a value that is not a finite number (${String(line.value)})`,
        })
      })
    },
    { immediate: true },
  )
  watch(
    () => props.referenceBands,
    (bands) => {
      bands.forEach((band, position) => {
        if (keepReferenceBands([band]).length > 0) return
        logGhostCode('GHOST121', {
          prop: 'referenceBands',
          position: String(position),
          problem: isValidDomain([band.from, band.to])
            ? 'an empty label'
            : `ends that are not two finite numbers in order (from ${String(band.from)} to ${String(band.to)})`,
        })
      })
    },
    { immediate: true },
  )
  watch(
    [() => props.referencePoints, index],
    ([marks, { pointPosition }]) => {
      marks.forEach((mark, position) => {
        const known = pointPosition.has(mark.pointKey)
        if (known && mark.label.trim() !== '') return
        logGhostCode('GHOST121', {
          prop: 'referencePoints',
          position: String(position),
          problem: known
            ? 'an empty label'
            : `the unknown point key "${mark.pointKey}"`,
        })
      })
    },
    { immediate: true },
  )
  watch(
    [referenceLines, () => props.yDomain],
    ([lines, domain]) => {
      if (!isValidDomain(domain)) return
      const [low, high] = domain
      const outside = lines.find(({ value }) => value < low || value > high)
      if (!outside) return
      logGhostCode('GHOST118', {
        label: outside.label,
        value: String(outside.value),
        low: String(low),
        high: String(high),
      })
    },
    { immediate: true },
  )
}

// ---- Exposed ---------------------------------------------------------------------------

defineExpose<LineChartExposed>({ focusPoint, focusPlot })
</script>

<template>
  <div
    ref="root"
    class="ghost-line-chart"
    data-part="root"
    data-ghost-line-chart
    :data-layout="layoutMode"
    :data-dir="dir"
  >
    <template v-if="!isEmpty">
      <component
        :is="interactiveLegend ? 'div' : 'ul'"
        :role="interactiveLegend ? 'toolbar' : undefined"
        data-part="legend"
        :aria-label="text.legendLabel"
        v-on="interactiveLegend ? toolbarListeners : {}"
      >
        <component
          :is="interactiveLegend ? 'button' : 'li'"
          v-for="row in legend"
          :key="row.series.key"
          v-bind="itemAttributes(row.series)"
          data-part="legend-item"
          :data-series-index="row.seriesIndex"
          :data-marker="row.marker"
          :data-dash="row.dash"
        >
          <svg
            data-part="legend-sample"
            aria-hidden="true"
            focusable="false"
            width="28"
            height="12"
            viewBox="0 0 28 12"
          >
            <line
              x1="0"
              y1="6"
              x2="28"
              y2="6"
              stroke="currentColor"
              stroke-width="2"
              :stroke-dasharray="DASH_ARRAY[row.dash]"
            />
            <path
              :d="markerPath(row.marker, 14, 6)"
              :fill="isOpenMarker(row.marker) ? 'none' : 'currentColor'"
              stroke="currentColor"
              stroke-width="1.5"
            />
          </svg>
          <span>{{ row.series.label }}</span>
        </component>
      </component>
      <GhostVisuallyHidden :id="summaryId" as="div" data-part="summary">
        {{ summaryText }}
      </GhostVisuallyHidden>
      <div v-if="allHidden" ref="empty" data-part="all-hidden" tabindex="-1">
        {{ emptyText }}
      </div>
      <div v-else ref="plot" data-part="plot" style="position: relative">
        <svg
          data-part="drawing"
          aria-hidden="true"
          focusable="false"
          width="100%"
          height="100%"
          :viewBox="drawing.viewBox"
          preserveAspectRatio="none"
          direction="ltr"
          font-size="12"
          style="position: absolute; inset: 0; overflow: visible"
        >
          <g data-part="axis-y">
            <line
              v-for="tick in drawing.yTicks"
              :key="`grid-${tick.key}`"
              data-part="gridline"
              :x1="drawing.region.left"
              :x2="drawing.regionRight"
              :y1="tick.y"
              :y2="tick.y"
              stroke="currentColor"
              stroke-opacity="0.15"
            />
            <text
              v-for="tick in drawing.yTicks"
              :key="`tick-${tick.key}`"
              data-part="tick"
              :x="drawing.yTickX"
              :y="tick.y"
              :text-anchor="drawing.yTickAnchor"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ tick.text }}
            </text>
            <text
              v-if="drawing.yTitle && yLabel"
              data-part="axis-title"
              :x="drawing.yTitle.x"
              :y="drawing.yTitle.y"
              :transform="`rotate(${drawing.yTitle.rotate} ${drawing.yTitle.x} ${drawing.yTitle.y})`"
              text-anchor="middle"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ yLabel }}
            </text>
          </g>
          <g data-part="axis-x">
            <text
              v-for="tick in drawing.xTicks"
              :key="tick.key"
              data-part="tick"
              :x="tick.x"
              :y="drawing.xTickY"
              text-anchor="middle"
              fill="currentColor"
            >
              {{ tick.text }}
            </text>
            <text
              v-if="drawing.xTitle && xLabel"
              data-part="axis-title"
              :x="drawing.xTitle.x"
              :y="drawing.xTitle.y"
              text-anchor="middle"
              fill="currentColor"
            >
              {{ xLabel }}
            </text>
          </g>
          <line
            data-part="baseline"
            :x1="drawing.region.left"
            :x2="drawing.regionRight"
            :y1="drawing.baselineY"
            :y2="drawing.baselineY"
            stroke="currentColor"
          />
          <template v-for="band in drawing.bands" :key="band.index">
            <g data-part="reference-band" :data-reference-index="band.index">
              <rect
                :x="drawing.region.left"
                :y="band.y"
                :width="drawing.region.width"
                :height="band.height"
                fill="currentColor"
                fill-opacity="0.08"
              />
              <!-- They show the band where a faint fill does not. -->
              <line
                v-for="end in band.ends"
                :key="end"
                :x1="drawing.region.left"
                :x2="drawing.regionRight"
                :y1="end"
                :y2="end"
                stroke="currentColor"
                stroke-width="1"
              />
            </g>
            <text
              data-part="reference-band-label"
              :data-reference-index="band.index"
              :x="drawing.referenceLabelX"
              :y="px(band.labelY)"
              :text-anchor="drawing.labelAnchor"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ band.label }}
            </text>
          </template>
          <!-- Before every line, so no fill covers another series. -->
          <template v-for="entry in drawing.series" :key="entry.key">
            <path
              v-for="(d, runIndex) in entry.areas"
              :key="runIndex"
              data-part="area"
              :data-dimmed="dimmed(entry.key)"
              :data-series-index="entry.seriesIndex"
              :d="d"
              fill="currentColor"
              fill-opacity="0.15"
            />
          </template>
          <template
            v-for="reference in drawing.references"
            :key="reference.index"
          >
            <line
              data-part="reference-line"
              :data-reference-index="reference.index"
              :x1="drawing.region.left"
              :x2="drawing.regionRight"
              :y1="reference.y"
              :y2="reference.y"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="12 4"
            />
            <text
              data-part="reference-label"
              :data-reference-index="reference.index"
              :x="drawing.referenceLabelX"
              :y="px(reference.labelY)"
              :text-anchor="drawing.labelAnchor"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ reference.label }}
            </text>
          </template>
          <template v-for="(mark, markIndex) in drawing.marks" :key="markIndex">
            <line
              data-part="reference-point"
              :data-reference-index="markIndex"
              :x1="mark.x"
              :x2="mark.x"
              :y1="drawing.region.top"
              :y2="drawing.regionBottom"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="2 4"
            />
            <text
              data-part="reference-point-label"
              :data-reference-index="markIndex"
              :x="px(mark.labelX)"
              :y="px(mark.labelY)"
              :text-anchor="mark.anchor"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ mark.label }}
            </text>
          </template>
          <g
            v-for="entry in drawing.series"
            :key="entry.key"
            data-part="series"
            :data-dimmed="dimmed(entry.key)"
            :data-series-index="entry.seriesIndex"
            :data-marker="entry.marker"
            :data-dash="entry.dash"
          >
            <path
              v-for="(d, runIndex) in entry.lines"
              :key="runIndex"
              data-part="line"
              :d="d"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linejoin="round"
              stroke-linecap="round"
              :stroke-dasharray="entry.dashArray"
            />
            <path
              v-for="point in entry.points"
              :key="point.key"
              data-part="marker"
              :d="point.d"
              :fill="entry.open ? 'none' : 'currentColor'"
              stroke="currentColor"
              stroke-width="1.5"
              :data-activatable="point.activatable ? '' : undefined"
              :data-isolated="point.isolated ? '' : undefined"
              :data-clipped="point.clipped ? '' : undefined"
            />
          </g>
          <line
            v-if="readout"
            data-part="guide"
            :x1="readout.guideX"
            :x2="readout.guideX"
            :y1="drawing.region.top"
            :y2="drawing.regionBottom"
            stroke="currentColor"
            stroke-opacity="0.5"
          />
          <text
            v-for="directLabel in drawing.directLabels"
            :key="directLabel.key"
            data-part="direct-label"
            :data-dimmed="dimmed(directLabel.key)"
            :data-series-index="directLabel.seriesIndex"
            :data-marker="directLabel.marker"
            :data-dash="directLabel.dash"
            :x="directLabel.x"
            :y="directLabel.y"
            :text-anchor="drawing.labelAnchor"
            dominant-baseline="middle"
            fill="currentColor"
          >
            {{ directLabel.series.label }}
          </text>
        </svg>
        <div
          ref="band"
          data-part="readout-band"
          :style="bandStyle"
          @pointerleave="onAreaPointerleave"
        >
          <div
            v-if="readout && readoutVisible"
            ref="readout"
            data-part="readout"
            aria-hidden="true"
            :data-side="readout.side"
            :style="readout.style"
          >
            <slot
              name="readout"
              :point="readout.point"
              :rows="readout.rows"
              :active-series-key="readout.activeSeriesKey"
            >
              <div data-part="readout-heading">{{ readout.point.label }}</div>
              <div
                v-for="row in readout.rows"
                :key="row.series.key"
                data-part="readout-row"
                :data-series-index="row.seriesIndex"
                :data-marker="row.marker"
                :data-dash="row.dash"
              >
                {{ row.series.label }} {{ row.text }}
              </div>
            </slot>
          </div>
        </div>
        <div
          ref="grid"
          role="grid"
          data-part="grid"
          :aria-label="label"
          aria-readonly="true"
          :aria-rowcount="rows.length"
          :aria-colcount="index.points.length"
          :aria-describedby="summaryId"
          :data-press-activates="pressActivates ? '' : undefined"
          :style="gridStyle"
          v-on="gridListeners"
        >
          <div
            v-for="row in rows"
            :key="row.key"
            role="row"
            data-part="row"
            :aria-rowindex="row.rowIndex + 1"
            :aria-label="row.series.label"
            :data-series-index="row.seriesIndex"
          >
            <div
              v-for="(cell, pointIndex) in row.cells"
              :key="cell.pointKey"
              :ref="cellRef(row.key, cell.pointKey)"
              role="gridcell"
              data-part="cell"
              :aria-colindex="pointIndex + 1"
              :aria-label="cell.name"
              :aria-current="openedKey === cell.key ? 'true' : undefined"
              :tabindex="tabStopKey === cell.key ? 0 : -1"
              :data-missing="
                cell.observation.value === undefined ? '' : undefined
              "
              :data-activatable="cell.activatable ? '' : undefined"
              :data-opened="openedKey === cell.key ? '' : undefined"
              :data-inspected="inspectedKey === cell.key ? '' : undefined"
              :data-focus-visible="
                focusVisibleKey === cell.key ? '' : undefined
              "
              :style="cell.style"
              style="position: absolute"
            />
          </div>
        </div>
      </div>
      <button
        v-if="!allHidden && valuesTable === 'toggle'"
        ref="toggle"
        type="button"
        data-part="table-toggle"
        :aria-expanded="tableOpen ? 'true' : 'false'"
        :aria-controls="tableId"
        :data-open="tableOpen ? '' : undefined"
        @click="toggleTable"
      >
        {{ tableOpen ? text.hideTable : text.showTable }}
      </button>
      <table v-if="!allHidden && tableShown" :id="tableId" data-part="table">
        <caption>
          {{
            text.tableCaption(label)
          }}<template v-for="entry in referenceTexts" :key="entry.part"
            >{{ ' '
            }}<span :data-part="`caption-reference-${entry.part}`">{{
              entry.text
            }}</span></template
          >
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ xLabel ?? text.pointColumn }}</th>
            <th v-for="row in rows" :key="row.key" scope="col">
              {{ row.series.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="tableRow in tableRows" :key="tableRow.key">
            <th scope="row">
              {{ tableRow.point.label
              }}<template v-if="tableRow.point.description"
                >, {{ tableRow.point.description }}</template
              >
            </th>
            <td v-for="entry in tableRow.cells" :key="entry.key">
              <button
                v-if="entry.cell.activatable"
                :ref="tableButtonRef(entry.key, tableRow.key)"
                type="button"
                tabindex="-1"
                data-part="table-button"
                :aria-current="
                  openedKey === entry.cell.key ? 'true' : undefined
                "
                :data-opened="openedKey === entry.cell.key ? '' : undefined"
                @click="onTableButtonClick(entry.key, tableRow.key)"
              >
                {{ entry.cell.valueText
                }}<GhostVisuallyHidden>{{ entry.context }}</GhostVisuallyHidden>
              </button>
              <template v-else>{{ entry.cell.valueText }}</template>
            </td>
          </tr>
        </tbody>
      </table>
    </template>
    <div v-else ref="empty" data-part="empty" tabindex="-1">
      <slot name="empty">{{ emptyText }}</slot>
    </div>
    <GhostVisuallyHidden data-part="status" role="status">
      {{ statusMessage }}
    </GhostVisuallyHidden>
  </div>
</template>
