<script
  setup
  lang="ts"
  generic="TSeries extends LineChartSeries, TPoint extends LineChartPoint"
>
import {
  asMeasured,
  percent,
  slotKey,
  type ChartIndex,
  DASH_ARRAY,
  MARKER_BOX,
  indexChart as indexLineChart,
  isOpenMarker,
  isValidDomain,
  keepReferenceBands,
  keepReferenceLines,
  markerPath,
  observationAt,
  pointRatios,
  px,
  seriesCues,
  LINE_CHART_GEOMETRY,
  at,
  drawLineChart,
  keepReferencePoints,
} from '@ghostvue/core/chart-parts'
import {
  computed,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import ChartTableAction from './ChartTableAction.vue'
import { refKey } from './chart-model'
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
  insideMarkerBox,
  inspectAt,
  readGeometry,
  resolveLineChartMessages,
  resolvePress,
} from './line-chart-model'
import {
  TITLE_SIZE,
  useChartInteraction,
  useChartMeasurement,
  useChartValues,
  useChartValuesTable,
  warnAboutChartData,
  warnAboutReferences,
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
    getValueHref: undefined,
    openedPoint: undefined,
    directLabels: 'auto',
    narrowBelow: 480,
    valuesTable: 'toggle',
    valuesTableOpen: undefined,
    defaultValuesTableOpen: false,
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

const { formatMeasured, formatNumber, isActivatable, tableHref } =
  useChartValues(props)

const referenceLines = computed(() => keepReferenceLines(props.referenceLines))
const referenceBands = computed(() => keepReferenceBands(props.referenceBands))
const referencePoints = computed(() =>
  keepReferencePoints(props.referencePoints, index.value),
)

// ---- Size, geometry and direction ------------------------------------------------------

const { size, geometry, dir, measure } = useChartMeasurement({
  elements: { root: rootRef, plot: plotRef },
  dir: () => props.dir,
  initialSize: props.initialSize,
  defaultGeometry: LINE_CHART_GEOMETRY,
  readGeometry,
  onMeasure: measureTicks,
  labelAxes: [['--ghost-line-chart-y-axis-width', '[data-part="axis-y"]']],
  labels: (): string => drawing.value.yTicks.map(({ text }) => text).join(),
  taken: (): number =>
    (props.yLabel ? TITLE_SIZE * geometry.value.textScale : 0) +
    (showDirectLabels.value ? geometry.value.directLabelWidth : 0),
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

const plan = computed(() =>
  drawLineChart(props, {
    ...size.value,
    index: index.value,
    geometry: geometry.value,
    dir: dir.value,
    ratios: placement.value.ratios,
    directLabels: showDirectLabels.value,
    referenceLines: referenceLines.value,
    referenceBands: referenceBands.value,
    marks: referencePoints.value,
    markWidths: markWidths.value,
    tickWidths: tickWidths.value,
    formatValue: formatNumber,
  }),
)

const drawing = computed(() => plan.value.drawing)

// ---- Rows and cells (one pass per data or layout change) -------------------------------

type ChartBox = Record<'left' | 'top' | 'width' | 'height', number>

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
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
  readonly cells: readonly CellModel[]
}

/** Position and size of a box inside an area, both in layout pixels. */
function percentBox(box: ChartBox, area: ChartBox): Record<string, string> {
  return {
    left: percent(box.left - area.left, area.width),
    top: percent(box.top - area.top, area.height),
    width: percent(box.width, area.width),
    height: percent(box.height, area.height),
  }
}

const rows = computed<RowModel[]>(() => {
  const idx = index.value
  const { frame, centers } = plan.value
  const { region } = frame
  const messages = text.value
  return idx.series.map((series, rowIndex) => ({
    ...at(drawing.value.series, rowIndex),
    series,
    cells: idx.points.map((point, pointIndex): CellModel => {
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
            ...frame.column(pointIndex),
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
        style: percentBox(box, region),
      }
    }),
  }))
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

const openedKey = computed(() => refKey(props.openedPoint))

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

/* Widths of the x tick labels drawn so far, by point. The chart keeps the labels at
 * both ends inside. Empty on the server and in the first render. */
const tickWidths = shallowRef<ReadonlyMap<string, number>>(new Map())
let widthsFor: readonly unknown[] = []

function measureTicks(): void {
  const labels =
    plotRef.value?.querySelectorAll<SVGTextElement>(
      '[data-part="axis-x"] > [data-part="tick"]',
    ) ?? []
  // Room for one label can hide it for another. Its width stays known, or the
  // two layouts would alternate.
  const basis = [index.value, geometry.value]
  const widths = new Map(
    basis.every((value, i) => value === widthsFor[i]) ? tickWidths.value : [],
  )
  widthsFor = basis
  drawing.value.xTicks.forEach(({ key }, i) => {
    const label = labels[i]
    // Not in a test DOM.
    const width =
      label && 'getComputedTextLength' in label
        ? label.getComputedTextLength()
        : 0
    // A hidden chart has none. It is measured when it shows.
    if (width > 0) widths.set(key, width)
  })
  if (String([...widths]) !== String([...tickWidths.value]))
    tickWidths.value = widths
}

onMounted(measureTicks)
watch(drawing, measureTicks, { flush: 'post' })

const gridStyle = computed((): CSSProperties => ({
  position: 'absolute',
  ...percentBox(drawing.value.region, { ...drawing.value, left: 0, top: 0 }),
  touchAction: 'pan-y',
}))

const bandStyle = computed((): CSSProperties => {
  const { region, height } = drawing.value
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
  layoutSize: () => drawing.value,
  inspectAt: (x, y) => inspectAt(plan.value.frame, plan.value.centers, x, y),
  resolvePress: (x, y, focused) => {
    const { frame, centers } = plan.value
    const resolved = resolvePress(frame, centers, x, y, focused)
    return {
      ...resolved,
      inside: insideMarkerBox(centers, resolved, x, y),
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
  const { frame: layout } = plan.value
  const x = layout.x(slot.pointIndex)
  const fromStart = layout.dir === 'rtl' ? layout.width - x : x
  return {
    point,
    rows: readoutRows,
    activeSeriesKey: active.key,
    guideX: px(x),
    side: fromStart <= layout.width / 2 ? 'start' : 'end',
    style: { '--ghost-line-chart-readout-x': percent(x, layout.width) },
  }
})

// ---- Values table ----------------------------------------------------------------------

const { tableOpen, tableShown, toggleTable } = useChartValuesTable({
  mode: () => props.valuesTable,
  open: () => props.valuesTableOpen,
  defaultOpen: props.defaultValuesTableOpen,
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
    input: () => [props.series, props.points],
    codes: {
      duplicateKey: 'GHOST112',
      duplicateValue: 'GHOST113',
      droppedValue: 'GHOST114',
      outsideDomain: 'GHOST115',
      invalidDomain: 'GHOST116',
    },
    index,
    domain: () => props.yDomain,
    size: ['GhostLineChart', 260],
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
  warnAboutReferences({
    codes: { line: 'GHOST117', band: 'GHOST121', outside: 'GHOST118' },
    lines: () => props.referenceLines,
    bands: () => props.referenceBands,
    domain: () => (isValidDomain(props.yDomain) ? props.yDomain : undefined),
  })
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
        v-if="interactiveLegend || legend.length > 1"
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
          </template>
          <g
            v-for="(entry, rowIndex) in drawing.series"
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
              :data-activatable="
                rows[rowIndex]?.cells[point.pointIndex]?.activatable
                  ? ''
                  : undefined
              "
              :data-isolated="point.isolated ? '' : undefined"
              :data-clipped="point.clipped ? '' : undefined"
            />
          </g>
          <!-- Over the series, with an outline that keeps the text readable there. -->
          <text
            v-for="band in drawing.bands"
            :key="band.index"
            data-part="reference-band-label"
            :data-reference-index="band.index"
            :x="drawing.referenceLabelX"
            :y="band.labelY"
            :text-anchor="drawing.labelAnchor"
            dominant-baseline="middle"
            fill="currentColor"
            stroke="Canvas"
            stroke-width="3"
            paint-order="stroke"
          >
            {{ band.label }}
          </text>
          <text
            v-for="reference in drawing.references"
            :key="reference.index"
            data-part="reference-label"
            :data-reference-index="reference.index"
            :x="drawing.referenceLabelX"
            :y="reference.labelY"
            :text-anchor="drawing.labelAnchor"
            dominant-baseline="middle"
            fill="currentColor"
            stroke="Canvas"
            stroke-width="3"
            paint-order="stroke"
          >
            {{ reference.label }}
          </text>
          <text
            v-for="(mark, markIndex) in drawing.marks"
            :key="markIndex"
            data-part="reference-point-label"
            :data-reference-index="markIndex"
            :x="mark.labelX"
            :y="mark.labelY"
            :text-anchor="mark.anchor"
            dominant-baseline="middle"
            fill="currentColor"
            stroke="Canvas"
            stroke-width="3"
            paint-order="stroke"
          >
            {{ mark.label }}
          </text>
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
            {{ directLabel.label }}
          </text>
        </svg>
        <div
          ref="band"
          data-part="readout-band"
          :style="bandStyle"
          @pointerleave="onAreaPointerleave($event)"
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
            v-for="(row, rowIndex) in rows"
            :key="row.key"
            role="row"
            data-part="row"
            :aria-rowindex="rowIndex + 1"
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
        :aria-expanded="tableOpen"
        :aria-controls="tableId"
        :data-open="tableOpen ? '' : undefined"
        @click="toggleTable()"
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
              <ChartTableAction
                v-if="entry.cell.activatable"
                :register="tableButtonRef(entry.key, tableRow.key)"
                :href="tableHref(entry.cell.observation)"
                :opened="openedKey === entry.cell.key"
                @press="onTableButtonClick(entry.key, tableRow.key)"
              >
                {{ entry.cell.valueText
                }}<GhostVisuallyHidden>{{ entry.context }}</GhostVisuallyHidden>
              </ChartTableAction>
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
