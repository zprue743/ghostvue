<script
  setup
  lang="ts"
  generic="TSeries extends GhostScatterChartSeries = GhostScatterChartSeries"
>
import { computed, useTemplateRef, watch, type CSSProperties } from 'vue'

import {
  isValidDomain,
  percent,
  px,
  slotKey,
  type ChartSlot,
} from './chart-model'
import { logGhostCode } from './dev-codes'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostScatterChartEmits,
  GhostScatterChartExposed,
  GhostScatterChartMeasure,
  GhostScatterChartObservation,
  GhostScatterChartProps,
  GhostScatterChartSeries,
  GhostScatterChartSlots,
} from './ghost-scatter-chart'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { isOpenMarker, markerPath } from './line-chart-model'
import {
  SCATTER_GEOMETRY,
  cellRadius,
  createScatterMoves,
  defaultScatterChartMessages,
  insideCell,
  largestSize,
  layoutScatter,
  markAt,
  overlappingMarks,
  readScatterGeometry,
  repairScatterStop,
  scatterIndex,
  scatterRows,
  type ScatterPoint,
  type ScatterRow,
} from './scatter-chart-model'
import {
  useChartInteraction,
  useChartMeasurement,
  useChartValuesTable,
} from './use-chart-interaction'
import { useChartLegend } from './use-chart-legend'
import { useGhostId } from './use-ghost-id'

/*
 * Headless GhostScatterChart (docs/components/scatter-chart-spec.md). Built
 * as GhostLineChart is: a decorative SVG under a positioned HTML grid, with
 * series as rows and one Tab stop. Here each row has points of its own, in the
 * order of their x values.
 *
 * Native attributes, `class` and `style` fall through to the root.
 */

type Point = ScatterPoint<TSeries>
type Observation = GhostScatterChartObservation<TSeries>

const props = withDefaults(
  defineProps<
    GhostScatterChartProps<TSeries> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    sizeLabel: undefined,
    xDomain: undefined,
    yDomain: undefined,
    formatX: undefined,
    formatY: undefined,
    formatSize: undefined,
    activatable: false,
    openedPoint: undefined,
    locale: undefined,
    dir: undefined,
    valuesTable: 'toggle',
    valuesTableOpen: undefined,
    defaultValuesTableOpen: false,
    initialSize: () => ({ width: 640, height: 320 }),
    interactiveLegend: false,
    hiddenSeries: undefined,
    defaultHiddenSeries: () => [],
    messages: undefined,
  },
)

const emit = defineEmits<GhostScatterChartEmits<TSeries>>()

defineSlots<GhostScatterChartSlots<TSeries>>()

const baseId = useGhostId('ghost-scatter-chart')
const summaryId = computed(() => `${baseId.value}-summary`)
const tableId = computed(() => `${baseId.value}-table`)

const plotRef = useTemplateRef<HTMLElement>('plot')
const gridRef = useTemplateRef<HTMLElement>('grid')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const emptyRef = useTemplateRef<HTMLElement>('empty')
const toggleRef = useTemplateRef<HTMLElement>('toggle')
const rootRef = useTemplateRef<HTMLElement>('root')
const bandRef = useTemplateRef<HTMLElement>('band')

const configMessages = useConfigMessages('scatterChart', () => props.messages)
const text = computed(() => ({
  ...defaultScatterChartMessages,
  ...configMessages.value,
}))

// ---- Data ------------------------------------------------------------------------------

const fullIndex = computed(() =>
  scatterIndex<TSeries>(scatterRows<TSeries>(props.series)),
)
const isEmpty = computed(() => fullIndex.value.points.length === 0)
const {
  index: shownIndex,
  hiddenSeries: hiddenEntries,
  dimmed,
  itemAttributes,
  toolbarListeners,
} = useChartLegend<ScatterRow<TSeries>, Point>({
  all: fullIndex,
  interactive: () => props.interactiveLegend,
  hidden: () => props.hiddenSeries,
  defaultHidden: props.defaultHiddenSeries,
  onChange: (hidden) => {
    emit('update:hiddenSeries', hidden)
  },
  dir: () => dir.value,
})
/* A series without points stays in the legend and has no row. */
const index = computed(() =>
  scatterIndex<TSeries>(
    shownIndex.value.series.filter(({ points }) => points.length > 0),
  ),
)
const allHidden = computed(
  () => !isEmpty.value && index.value.points.length === 0,
)
/* Shown in place of the grid, and announced when focus goes there. */
const emptyText = computed(() =>
  allHidden.value ? text.value.allHidden : text.value.empty,
)

// ---- Values ----------------------------------------------------------------------------

const locale = useConfigLocale(props)
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const axes = computed(() => [
  { axis: 'x' as const, label: props.xLabel, format: props.formatX },
  { axis: 'y' as const, label: props.yLabel, format: props.formatY },
  ...(props.sizeLabel === undefined
    ? []
    : [
        {
          axis: 'size' as const,
          label: props.sizeLabel,
          format: props.formatSize,
        },
      ]),
])

/** One number of one axis as text. Without a point for ticks and ranges. */
function measure(
  { axis, label, format }: (typeof axes.value)[number],
  value: number | undefined,
  point?: TSeries['points'][number],
): GhostScatterChartMeasure {
  return {
    axis,
    label,
    text:
      value === undefined
        ? text.value.noData
        : // Called without a second argument, as its type says.
          !format
          ? numberFormat.value.format(value)
          : point
            ? format(value, point)
            : format(value),
  }
}

const isActivatable = (observation: Observation) =>
  typeof props.activatable === 'function'
    ? props.activatable(observation)
    : props.activatable

/* The text of every shown point, in index order. Apart from the layout, so a
 * resize does not call the application again. */
const cells = computed(() =>
  index.value.points.map((point) => {
    const { observation } = point
    const measures = axes.value.map((entry) =>
      measure(entry, point[entry.axis], observation.point),
    )
    return {
      point,
      observation,
      measures,
      name: text.value.cellName(observation, measures),
      activatable: isActivatable(observation),
    }
  }),
)

const sizeNote = computed(() => {
  const size = axes.value[2]
  const largest = largestSize(index.value.points)
  return size && largest !== undefined
    ? text.value.sizeNote(measure(size, largest))
    : undefined
})

const summaryText = computed(() => {
  const { points } = index.value
  const range = (entry: (typeof axes.value)[number]) => {
    const values = points.map((point) => point[entry.axis] ?? 0)
    const least = values.reduce((a, b) => Math.min(a, b))
    const most = values.reduce((a, b) => Math.max(a, b))
    return { ...measure(entry, least), toText: measure(entry, most).text }
  }
  return [
    // With every point hidden, the text in place of the grid says so.
    ...(allHidden.value
      ? []
      : [
          text.value.summary({
            series: shownIndex.value.series.map(({ source }) => source),
            pointCount: points.length,
            ranges: axes.value.slice(0, 2).map(range),
            dir: dir.value,
          }),
          cells.value.some(({ activatable }) => activatable) &&
            text.value.activateHint,
        ]),
    hiddenEntries.value.length > 0 &&
      text.value.hiddenSummary(hiddenEntries.value.map(({ source }) => source)),
  ]
    .filter(Boolean)
    .join(' ')
})

const openedKey = computed(
  () =>
    props.openedPoint &&
    slotKey(props.openedPoint.seriesKey, props.openedPoint.pointKey),
)

// ---- Size and layout -------------------------------------------------------------------

const { size, geometry, dir } = useChartMeasurement({
  elements: { root: rootRef, plot: plotRef },
  dir: () => props.dir,
  initialSize: props.initialSize,
  defaultGeometry: SCATTER_GEOMETRY,
  readGeometry: readScatterGeometry,
})

/* Room for the axis titles, added to the axis areas. */
const TITLE_SIZE = 16
const NARROW_REGION = 120

const sized = computed(() => props.sizeLabel !== undefined)
const titleSize = computed(() => TITLE_SIZE * geometry.value.textScale)
const layout = computed(() =>
  layoutScatter({
    points: index.value.points,
    size: size.value,
    geometry: {
      ...geometry.value,
      yAxisWidth: geometry.value.yAxisWidth + titleSize.value,
      xAxisHeight: geometry.value.xAxisHeight + titleSize.value,
    },
    dir: dir.value,
    sized: sized.value,
    xDomain: props.xDomain,
    yDomain: props.yDomain,
  }),
)

/* A row of the grid with its cells, each with its position in the index. */
const rows = computed(() =>
  index.value.series.map((row, rowIndex) => ({
    ...row,
    rowIndex,
    positions: row.points.map(({ key }) => ({
      key,
      position: index.value.pointPosition.get(key) ?? 0,
    })),
  })),
)
const columnCount = computed(() =>
  Math.max(...rows.value.map(({ points }) => points.length)),
)

const cellStyles = computed((): CSSProperties[] => {
  const { region, marks } = layout.value
  return marks.map((mark) => {
    const half = cellRadius(mark)
    return {
      left: percent(mark.x - half - region.left, region.width),
      top: percent(mark.y - half - region.top, region.height),
      width: percent(2 * half, region.width),
      height: percent(2 * half, region.height),
    }
  })
})

// ---- Drawing ---------------------------------------------------------------------------

const rowOf = (point: Point) =>
  fullIndex.value.series[point.observation.seriesIndex]

/*
 * An outline keeps overlapping marks apart: around a filled mark in the color
 * behind it, around a bubble in its own.
 */
function paint(marker: ScatterRow['marker'], state?: 'missing' | 'zero') {
  const open = isOpenMarker(marker) || state !== undefined
  const bubble = sized.value
  return {
    fill: open ? 'none' : 'currentColor',
    'fill-opacity': bubble ? 0.25 : undefined,
    stroke: open || bubble ? 'currentColor' : 'Canvas',
    'stroke-width': open || bubble ? 1.5 : 1,
    'stroke-dasharray': state === 'missing' ? '3 1.7' : undefined,
    'data-size': state,
  }
}

/* The marks in index order, as attributes of their path. */
const drawn = computed(() =>
  cells.value.flatMap(({ point, activatable }, position) => {
    const mark = layout.value.marks[position]
    const row = rowOf(point)
    if (!mark || !row) return []
    const { marker, seriesIndex } = row
    const state =
      sized.value && !point.size
        ? point.size === undefined
          ? 'missing'
          : 'zero'
        : undefined
    return [
      {
        key: point.key,
        seriesKey: row.key,
        seriesIndex,
        marker,
        mark,
        attributes: {
          d: markerPath(marker, mark.x, mark.y, mark.r),
          ...paint(marker, state),
          'data-activatable': activatable ? '' : undefined,
          'data-clipped': mark.clipped ? '' : undefined,
        },
      },
    ]
  }),
)

/*
 * Largest first, so a small mark is never under a big one. Marks of one series
 * that follow each other share a group; with equal marks that is one for each
 * series.
 */
const groups = computed(() => {
  const result: { key: string; marks: typeof drawn.value }[] = []
  for (const entry of [...drawn.value].sort((a, b) => b.mark.r - a.mark.r)) {
    const last = result[result.length - 1]
    if (last?.marks[0]?.seriesIndex === entry.seriesIndex)
      last.marks.push(entry)
    else result.push({ key: entry.key, marks: [entry] })
  }
  return result
})

const drawing = computed(() => {
  const { width, region, xTicks, yTicks } = layout.value
  const rtl = dir.value === 'rtl'
  const right = region.left + region.width
  const bottom = region.top + region.height
  const { textScale } = geometry.value
  const titleInset = 10 * textScale
  const [x, y] = axes.value
  const ticks = (
    entry: typeof x,
    list: readonly { readonly value: number; readonly at: number }[],
  ) =>
    list.map(({ value, at }) => ({
      key: value,
      at: px(at),
      text: entry ? measure(entry, value).text : '',
    }))
  return {
    region,
    right,
    bottom,
    /* The side of the y axis. */
    start: rtl ? right : region.left,
    yTickX: px(rtl ? right + 6 : region.left - 6),
    yTickAnchor: rtl ? 'start' : 'end',
    xTicks: ticks(x, xTicks),
    yTicks: ticks(y, yTicks),
    xTickY: px(bottom + 16 * textScale),
    xTitleY: px(bottom + (16 + TITLE_SIZE) * textScale),
    /* A title that is wider than a narrow region starts below the y axis. */
    ...(region.width < NARROW_REGION * textScale
      ? {
          xTitleX: px(rtl ? region.left : right),
          xTitleAnchor: rtl ? 'start' : 'end',
        }
      : {
          xTitleX: px(region.left + region.width / 2),
          xTitleAnchor: 'middle',
        }),
    yTitleX: px(rtl ? width - titleInset : titleInset),
    yTitleY: px(region.top + region.height / 2),
    yTitleAngle: rtl ? 90 : -90,
  }
})

const gridStyle = computed((): CSSProperties => {
  const { region, width, height } = layout.value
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
  const { region, height } = layout.value
  return {
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: percent(region.top, height),
  }
})

// ---- Interaction -----------------------------------------------------------------------

const { move, reset } = createScatterMoves()

function slotOf(key: string) {
  const { seriesPosition, pointPosition, points } = index.value
  const pointIndex = pointPosition.get(key)
  const point = pointIndex === undefined ? undefined : points[pointIndex]
  const seriesIndex = point && seriesPosition.get(point.observation.seriesKey)
  return pointIndex === undefined || seriesIndex === undefined
    ? undefined
    : { seriesIndex, pointIndex }
}

/* The mark that the pointer was near last. */
let pointed = ''

/** The mark at a position, or the last one until the pointer nears another. */
function inspectAt(x: number, y: number): ChartSlot | undefined {
  const position = markAt(layout.value.marks, x, y)
  const near = position === undefined ? undefined : index.value.points[position]
  if (near) pointed = near.key
  return near || pointerSlot.value ? slotOf(pointed) : undefined
}

const {
  tabStopKey,
  focusVisibleKey,
  cellRef,
  tableButtonRef,
  statusMessage,
  pointerSlot,
  pressActivates,
  inspected,
  inspectedKey,
  readoutVisible,
  gridListeners,
  onAreaPointerleave,
  onTableButtonClick,
  focusPoint,
  focusPlot,
} = useChartInteraction<ScatterRow<TSeries>, Point>({
  index,
  dir,
  elements: {
    plot: plotRef,
    grid: gridRef,
    readout: readoutRef,
    empty: emptyRef,
    tableToggle: toggleRef,
  },
  layoutSize: () => layout.value,
  inspectAt,
  resolvePress: (x, y, focused) => {
    const inside = (position: number) => {
      const mark = layout.value.marks[position]
      return mark !== undefined && insideCell(mark, x, y)
    }
    if (focused && inside(focused.pointIndex))
      return { ...focused, inside: true, onFocused: true }
    const slot = inspectAt(x, y)
    return (
      slot && { ...slot, inside: inside(slot.pointIndex), onFocused: false }
    )
  },
  isActivatable: ({ point }) => isActivatable(point.observation),
  messages: () => ({
    empty: emptyText.value,
    // Every cell has a value here.
    noDataToOpen: () => '',
    notOpenable: ({ point }) => text.value.notOpenable(point.observation),
  }),
  onActivate: ({ point, origin }) => {
    emit('activate', { ...point.observation, origin })
  },
  move,
  repair: repairScatterStop,
  // No other chart has the same points.
  linkedPoint: () => undefined,
  onInspect: () => undefined,
  // The readout band sits directly above the grid, so a pointer can move onto it.
  keepsInspection: (target) =>
    (gridRef.value?.contains(target) ?? false) ||
    (bandRef.value?.contains(target) ?? false),
})

// ---- Readout ---------------------------------------------------------------------------

const readout = computed(() => {
  const position = inspected.value?.pointIndex ?? -1
  const cell = cells.value[position]
  const entry = drawn.value[position]
  if (!cell || !entry) return undefined
  const { width, marks } = layout.value
  const { x, y } = entry.mark
  const fraction = width > 0 ? x / width : 0
  return {
    entry,
    x: px(x),
    y: px(y),
    slot: {
      ...cell.observation,
      measures: cell.measures,
      marker: entry.marker,
      overlapping: overlappingMarks(marks, position),
    },
    side:
      (dir.value === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
    style: { '--ghost-scatter-chart-readout-x': percent(x, width) },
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

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  watch(
    [() => props.series, () => props.sizeLabel],
    ([series, sizeLabel]) => {
      let count = 0
      scatterRows(series, ({ kind, series: key, point, value }) => {
        if (kind === 'series') logGhostCode('GHOST238', { kind, key })
        else if (kind === 'point')
          logGhostCode('GHOST238', { kind, key: `${key}/${point ?? ''}` })
        else if (kind === 'number' || sizeLabel !== undefined)
          logGhostCode(kind === 'number' ? 'GHOST239' : 'GHOST240', {
            series: key,
            point: point ?? '',
            value: String(value),
          })
      }).forEach(({ points }) => (count += points.length))
      if (count > 500 || series.length > 8)
        logGhostCode('GHOST241', {
          points: String(count),
          series: String(series.length),
        })
    },
    { immediate: true },
  )
  watch(
    () => ({ xDomain: props.xDomain, yDomain: props.yDomain }),
    (domains) => {
      for (const [prop, domain] of Object.entries(domains)) {
        if (domain && !isValidDomain(domain))
          logGhostCode('GHOST242', {
            prop,
            low: String(domain[0]),
            high: String(domain[1]),
          })
      }
    },
    { immediate: true },
  )
}

// ---- Exposed ---------------------------------------------------------------------------

defineExpose<GhostScatterChartExposed>({
  focusPoint: ({ seriesKey, pointKey }, options) => {
    reset()
    return focusPoint(
      { seriesKey, pointKey: slotKey(seriesKey, pointKey) },
      options,
    )
  },
  focusPlot,
})
</script>

<template>
  <div
    ref="root"
    class="ghost-scatter-chart"
    data-part="root"
    data-ghost-scatter-chart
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
          v-for="row in fullIndex.series"
          :key="row.key"
          v-bind="itemAttributes(row)"
          data-part="legend-item"
          :data-series-index="row.seriesIndex"
          :data-marker="row.marker"
        >
          <svg
            data-part="legend-sample"
            aria-hidden="true"
            focusable="false"
            width="12"
            height="12"
            viewBox="0 0 12 12"
          >
            <path
              :d="markerPath(row.marker, 6, 6)"
              v-bind="paint(row.marker)"
            />
          </svg>
          <span>{{ row.label }}</span>
        </component>
      </component>
      <p v-if="sizeNote" data-part="size-note">{{ sizeNote }}</p>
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
          :viewBox="`0 0 ${px(layout.width)} ${px(layout.height)}`"
          preserveAspectRatio="none"
          direction="ltr"
          font-size="12"
          style="position: absolute; inset: 0; overflow: visible"
        >
          <g data-part="axis-y">
            <template v-for="tick in drawing.yTicks" :key="tick.key">
              <line
                data-part="gridline"
                :x1="drawing.region.left"
                :x2="drawing.right"
                :y1="tick.at"
                :y2="tick.at"
                stroke="currentColor"
                stroke-opacity="0.15"
              />
              <text
                data-part="tick"
                :x="drawing.yTickX"
                :y="tick.at"
                :text-anchor="drawing.yTickAnchor"
                dominant-baseline="middle"
                fill="currentColor"
              >
                {{ tick.text }}
              </text>
            </template>
            <text
              data-part="axis-title"
              :x="drawing.yTitleX"
              :y="drawing.yTitleY"
              :transform="`rotate(${drawing.yTitleAngle} ${drawing.yTitleX} ${drawing.yTitleY})`"
              text-anchor="middle"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ yLabel }}
            </text>
          </g>
          <g data-part="axis-x">
            <template v-for="tick in drawing.xTicks" :key="tick.key">
              <line
                data-part="gridline"
                :x1="tick.at"
                :x2="tick.at"
                :y1="drawing.region.top"
                :y2="drawing.bottom"
                stroke="currentColor"
                stroke-opacity="0.15"
              />
              <text
                data-part="tick"
                :x="tick.at"
                :y="drawing.xTickY"
                text-anchor="middle"
                fill="currentColor"
              >
                {{ tick.text }}
              </text>
            </template>
            <text
              data-part="axis-title"
              :x="drawing.xTitleX"
              :y="drawing.xTitleY"
              :text-anchor="drawing.xTitleAnchor"
              fill="currentColor"
            >
              {{ xLabel }}
            </text>
          </g>
          <g
            v-for="group in groups"
            :key="group.key"
            data-part="series"
            :data-dimmed="dimmed(group.marks[0]?.seriesKey ?? '')"
            :data-series-index="group.marks[0]?.seriesIndex"
            :data-marker="group.marks[0]?.marker"
          >
            <path
              v-for="entry in group.marks"
              :key="entry.key"
              data-part="marker"
              v-bind="entry.attributes"
            />
          </g>
          <template v-if="readout">
            <path
              data-part="guide"
              :d="`M ${drawing.start} ${readout.y} H ${readout.x} V ${drawing.bottom}`"
              fill="none"
              stroke="currentColor"
              stroke-opacity="0.5"
            />
            <!-- Once more, above the marks that cover it. -->
            <g
              data-part="series"
              :data-series-index="readout.entry.seriesIndex"
              :data-marker="readout.entry.marker"
            >
              <path
                data-part="marker"
                data-inspected
                v-bind="readout.entry.attributes"
              />
            </g>
          </template>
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
            <slot name="readout" v-bind="readout.slot">
              <div data-part="readout-heading">
                {{ readout.slot.point.label }}
              </div>
              <div
                v-for="entry in readout.slot.measures"
                :key="entry.axis"
                data-part="readout-row"
              >
                {{ entry.label }} {{ entry.text }}
              </div>
              <div v-if="readout.slot.overlapping" data-part="readout-overlap">
                {{ text.overlapping(readout.slot.overlapping) }}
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
          :aria-colcount="columnCount"
          :aria-describedby="summaryId"
          :data-press-activates="pressActivates ? '' : undefined"
          :style="gridStyle"
          v-on="gridListeners"
          @click="reset"
        >
          <div
            v-for="row in rows"
            :key="row.key"
            role="row"
            data-part="row"
            :aria-rowindex="row.rowIndex + 1"
            :aria-label="row.label"
            :data-series-index="row.seriesIndex"
          >
            <div
              v-for="({ key, position }, place) in row.positions"
              :key="key"
              :ref="cellRef(row.key, key)"
              role="gridcell"
              data-part="cell"
              :aria-colindex="place + 1"
              :aria-label="cells[position]?.name"
              :aria-current="openedKey === key ? 'true' : undefined"
              :tabindex="tabStopKey === slotKey(row.key, key) ? 0 : -1"
              :data-activatable="cells[position]?.activatable ? '' : undefined"
              :data-opened="openedKey === key ? '' : undefined"
              :data-inspected="
                inspectedKey === slotKey(row.key, key) ? '' : undefined
              "
              :data-focus-visible="
                focusVisibleKey === slotKey(row.key, key) ? '' : undefined
              "
              :style="cellStyles[position]"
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
          }}
        </caption>
        <thead>
          <tr>
            <th v-if="fullIndex.series.length > 1" scope="col">
              {{ text.legendLabel }}
            </th>
            <th scope="col">{{ text.pointColumn }}</th>
            <th v-for="entry in axes" :key="entry.axis" scope="col">
              {{ entry.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="cell in cells" :key="cell.point.key">
            <td v-if="fullIndex.series.length > 1">
              {{ cell.observation.series.label }}
            </td>
            <th scope="row">
              <button
                v-if="cell.activatable"
                :ref="
                  tableButtonRef(cell.observation.seriesKey, cell.point.key)
                "
                type="button"
                tabindex="-1"
                data-part="table-button"
                :aria-current="
                  openedKey === cell.point.key ? 'true' : undefined
                "
                :data-opened="openedKey === cell.point.key ? '' : undefined"
                @click="
                  onTableButtonClick(cell.observation.seriesKey, cell.point.key)
                "
              >
                {{ cell.point.label
                }}<GhostVisuallyHidden>{{
                  text.tableButtonContext(cell.observation)
                }}</GhostVisuallyHidden>
              </button>
              <template v-else>{{ cell.point.label }}</template>
            </th>
            <td v-for="entry in cell.measures" :key="entry.axis">
              {{ entry.text }}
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
