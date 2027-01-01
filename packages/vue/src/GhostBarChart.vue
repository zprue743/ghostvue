<script
  setup
  lang="ts"
  generic="TSeries extends BarChartSeries, TPoint extends BarChartPoint"
>
import {
  SHARE_DOMAIN,
  PATTERN_ORDER,
  isBarDomain,
  missingCell,
  patternTile,
  rectPath,
  seriesPattern,
  stackPoints,
  asMeasured,
  at,
  indexChart,
  observationAt,
  percent,
  px,
  slotKey,
  type ChartIndex,
  keepReferenceBands,
  keepReferenceLines,
  BAR_CHART_GEOMETRY,
  barValueLabels,
  drawBarChart,
} from '@ghostvue/core/chart-parts'
import {
  computed,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import {
  inspectBarAt,
  readBarChartGeometry,
  resolveBarChartMessages,
  resolveBarPress,
} from './bar-chart-model'
import { applyMove, shareText, refKey } from './chart-model'
import { logGhostCode } from './dev-codes'
import type {
  BarChartExposed,
  BarChartObservation,
  BarChartPoint,
  BarChartReadoutRow,
  BarChartSeries,
  BarChartSize,
  BarChartTotal,
  GhostBarChartEmits,
  GhostBarChartProps,
  GhostBarChartSlots,
} from './ghost-bar-chart'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import ChartTableAction from './ChartTableAction.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import {
  axisTexts,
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
 * Headless GhostBarChart (docs/components/bar-chart-spec.md). Built like
 * GhostLineChart: a decorative, `aria-hidden` native SVG under a positioned
 * HTML grid that holds one roving Tab stop. Grid rows and columns match the
 * screen, so in `horizontal` rows are points and columns are series.
 *
 * Every pixel coordinate comes from one layout per data or size change; HTML
 * boxes are percentages of it and the SVG scales with it.
 *
 * Native attributes, `class` and `style` fall through to the root.
 */

const props = withDefaults(
  defineProps<
    GhostBarChartProps<TSeries, TPoint> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    orientation: 'vertical',
    layout: 'stacked',
    pointLabel: undefined,
    valueLabel: undefined,
    valueDomain: undefined,
    totals: undefined,
    valueLabels: false,
    referenceLines: () => [],
    referenceBands: () => [],
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    activatable: false,
    getValueHref: undefined,
    openedPoint: undefined,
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

const configMessages = useConfigMessages('barChart', () => props.messages)

const emit = defineEmits<GhostBarChartEmits<TSeries, TPoint>>()

defineSlots<GhostBarChartSlots<TSeries, TPoint>>()

const baseId = useGhostId('ghost-bar-chart')
const summaryId = computed(() => `${baseId.value}-summary`)
const tableId = computed(() => `${baseId.value}-table`)

const rootRef = useTemplateRef<HTMLElement>('root')
const plotRef = useTemplateRef<HTMLElement>('plot')
const gridRef = useTemplateRef<HTMLElement>('grid')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const emptyRef = useTemplateRef<HTMLElement>('empty')
const toggleRef = useTemplateRef<HTMLElement>('toggle')

const text = computed(() => resolveBarChartMessages(configMessages.value))
const vertical = computed(() => props.orientation === 'vertical')

// ---- Data ------------------------------------------------------------------------------

const fullIndex = computed<ChartIndex<TSeries, TPoint>>(() =>
  indexChart<TSeries, TPoint>(props.series, props.points),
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
const { locale, formatMeasured, formatNumber, isActivatable, tableHref } =
  useChartValues(props)

const stacks = computed(() =>
  stackPoints(index.value, props.orientation, props.layout),
)
/* Shares are rounded before; the digits are for a target such as 99.5%. */
const percentFormat = computed(
  () =>
    new Intl.NumberFormat(locale.value, {
      style: 'percent',
      maximumFractionDigits: 2,
    }),
)
const formatPercent = (share: number) => percentFormat.value.format(share)
/* Value ticks and references. */
const formatAxis = (value: number) =>
  props.layout === 'percent' ? formatPercent(value) : formatNumber(value)

const referenceLines = computed(() => keepReferenceLines(props.referenceLines))
const referenceBands = computed(() => keepReferenceBands(props.referenceBands))
/* The drawing is aria-hidden, so this is the only text the references have. */
const referenceTexts = computed(() => {
  const messages = text.value
  const lines = referenceLines.value.map((line) => ({
    line,
    valueText: formatAxis(line.value),
  }))
  const bands = referenceBands.value.map((band) => ({
    band,
    fromText: formatAxis(band.from),
    toText: formatAxis(band.to),
  }))
  return [
    lines.length > 0 && {
      part: 'lines',
      text: messages.referenceLineSummary(lines),
    },
    bands.length > 0 && {
      part: 'bands',
      text: messages.referenceBandSummary(bands),
    },
  ].filter((entry) => entry !== false)
})

/* By point; `undefined` when totals are not shown. */
const totals = computed(() => {
  const shown = props.totals ?? props.layout !== 'grouped'
  if (!shown || index.value.series.length < 2) return undefined
  const { noData, incompleteTotal } = text.value
  return stacks.value.map(({ total, incomplete }): BarChartTotal => {
    const valueText = total === undefined ? noData : formatNumber(total)
    return {
      value: total,
      incomplete,
      text:
        incomplete && total !== undefined
          ? incompleteTotal(valueText)
          : valueText,
    }
  })
})

// ---- Layout ----------------------------------------------------------------------------

const { size, geometry, dir, tickWidths, measure } = useChartMeasurement({
  elements: { root: rootRef, plot: plotRef },
  dir: () => props.dir,
  initialSize: props.initialSize,
  defaultGeometry: BAR_CHART_GEOMETRY,
  readGeometry: readBarChartGeometry,
  pointLabels: {
    axis: 'axis-point',
    ticks: (): readonly { readonly key: string }[] =>
      vertical.value ? (drawing.value.axes[1]?.ticks ?? []) : [],
    data: (): unknown => index.value,
  },
  labelAxes: [
    [
      '--ghost-bar-chart-value-axis-size',
      '[data-orientation="vertical"] > * > * > [data-part="axis-value"]',
    ],
  ],
  labels: (): string => axisTexts(drawing.value.axes),
  taken: (): number =>
    props.valueLabel ? TITLE_SIZE * geometry.value.textScale : 0,
  scaleInputs: (): readonly unknown[] =>
    valueLabels.value.length > 0
      ? [
          valueLabels.value,
          referenceLines.value,
          referenceBands.value,
          props.valueDomain,
        ]
      : [],
})

// A stylesheet can set the sizes per `data-orientation` and `data-bar-layout`, and
// the plot can keep its own size, so no resize would report the change.
watch([() => props.orientation, () => props.layout], measure, {
  flush: 'post',
})

const valueLabels = computed(() =>
  props.valueLabels
    ? barValueLabels(
        index.value,
        stacks.value,
        props.layout,
        formatMeasured,
        (pointIndex) => totals.value?.[pointIndex]?.text,
      )
    : [],
)
/*
 * Sizes of the texts whose place depends on them, by part and text. Empty on the
 * server and in the first render, which then have no value labels.
 */
const textSizes = shallowRef<ReadonlyMap<string, BarChartSize>>(new Map())
const sizeKey = (part: string, label: string) => `${part} ${label}`
const sizedTexts = computed(() => [
  ...valueLabels.value.map((label) => ['value-label', label.text] as const),
  ...(vertical.value
    ? []
    : [
        ...referenceLines.value.map(
          ({ label }) => ['reference-label', label] as const,
        ),
        ...referenceBands.value.map(
          ({ label }) => ['reference-band-label', label] as const,
        ),
      ]),
])

function measureTexts(): void {
  const sizes = new Map<string, BarChartSize>()
  const drawing = plotRef.value?.querySelector('[data-part="drawing"]')
  if (drawing && sizedTexts.value.length > 0) {
    // One element for all of them, gone before the browser paints.
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    drawing.append(probe)
    for (const [part, label] of sizedTexts.value) {
      const key = sizeKey(part, label)
      if (sizes.has(key)) continue
      probe.setAttribute('data-part', part)
      probe.textContent = label
      // Not in a test DOM. Unlike a box on the page, free of any transform.
      if (!('getBBox' in probe)) break
      const { width, height } = probe.getBBox()
      sizes.set(key, { width, height })
    }
    probe.remove()
  }
  if (JSON.stringify([...sizes]) !== JSON.stringify([...textSizes.value]))
    textSizes.value = sizes
}

onMounted(measureTexts)
watch([sizedTexts, size, geometry], measureTexts, { flush: 'post' })

const plan = computed(() =>
  drawBarChart(props, {
    ...size.value,
    index: index.value,
    stacks: stacks.value,
    geometry: geometry.value,
    dir: dir.value,
    referenceLines: referenceLines.value,
    referenceBands: referenceBands.value,
    valueLabels: valueLabels.value,
    textSize: (part, label) => textSizes.value.get(sizeKey(part, label)),
    tickWidths: tickWidths.value,
    formatAxis,
  }),
)
const drawing = computed(() => plan.value.drawing)

// ---- Cells -----------------------------------------------------------------------------

interface CellModel {
  readonly key: string
  readonly seriesIndex: number
  readonly pointIndex: number
  readonly observation: BarChartObservation<TSeries, TPoint>
  readonly valueText: string
  readonly share: number | undefined
  readonly name: string
  readonly activatable: boolean
  readonly style: Record<string, string>
}

/* Every series, for the legend. The place in the full list decides the cues. */
const legend = computed(() =>
  fullIndex.value.series.map((series, seriesIndex) => {
    const pattern = seriesPattern(series, seriesIndex)
    const tile = patternTile(pattern)
    const patternId = `${baseId.value}-pattern-${String(seriesIndex)}`
    return {
      series,
      seriesIndex,
      pattern,
      patternId,
      tile,
      fill: tile ? `url(#${patternId})` : 'currentColor',
      hidden: !index.value.seriesPosition.has(series.key),
    }
  }),
)
/* The shown series, in step with `index`. */
const seriesModels = computed(() =>
  legend.value.filter(({ hidden }) => !hidden),
)

/* `[series][point]`, in both orientations. */
const cells = computed<CellModel[][]>(() => {
  const idx = index.value
  const { frame, segments } = plan.value
  const { region } = frame
  const messages = text.value
  return idx.series.map((series, seriesIndex) =>
    idx.points.map((point, pointIndex): CellModel => {
      const observation = observationAt(idx, seriesIndex, pointIndex)
      const measured = asMeasured(observation)
      const { shares } = at(stacks.value, pointIndex)
      const share = shares?.[seriesIndex]
      let valueText = measured ? formatMeasured(measured) : messages.noData
      if (measured && props.layout === 'percent')
        valueText =
          share === undefined
            ? messages.valueWithoutShare(valueText)
            : messages.valueWithShare(
                valueText,
                shareText(share, formatPercent),
              )
      const box = frame.place(
        segments[pointIndex]?.[seriesIndex]?.cell ??
          missingCell(frame, pointIndex, seriesIndex),
      )
      return {
        key: slotKey(series.key, point.key),
        seriesIndex,
        pointIndex,
        observation,
        valueText,
        share,
        name: messages.cellName(
          observation,
          valueText,
          totals.value?.[pointIndex],
        ),
        activatable: measured !== undefined && isActivatable(measured),
        style: {
          left: percent(box.left - region.left, region.width),
          top: percent(box.top - region.top, region.height),
          width: percent(box.width, region.width),
          height: percent(box.height, region.height),
        },
      }
    }),
  )
})

/* The grid as it reads on screen: rows of series, or rows of points. */
const gridRows = computed(() =>
  vertical.value
    ? index.value.series.map((series, seriesIndex) => ({
        key: series.key,
        label: series.label,
        seriesIndex,
        cells: cells.value[seriesIndex] ?? [],
      }))
    : index.value.points.map((point, pointIndex) => ({
        key: point.key,
        label: point.label,
        seriesIndex: undefined,
        cells: cells.value.flatMap((row) => row[pointIndex] ?? []),
      })),
)

const summary = computed(() => {
  const { series, points } = index.value
  const messages = text.value
  return [
    // With every series hidden, the text in place of the grid says so.
    !allHidden.value &&
      messages.summary({ series, points, layout: props.layout }),
    cells.value.some((row) => row.some((cell) => cell.activatable)) &&
      messages.activateHint,
    ...(allHidden.value ? [] : referenceTexts.value.map((entry) => entry.text)),
    hiddenEntries.value.length > 0 &&
      messages.hiddenSummary(hiddenEntries.value),
  ]
    .filter(Boolean)
    .join(' ')
})

const openedKey = computed(() => refKey(props.openedPoint))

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
  layoutSize: () => plan.value.frame,
  inspectAt: (x, y) =>
    inspectBarAt(plan.value.frame, plan.value.segments, x, y),
  resolvePress: (x, y, focused, touch) => {
    const { frame, segments } = plan.value
    return resolveBarPress(frame, segments, x, y, focused, touch)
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
  // Leaving the grid sideways and then going up reaches the readout (spec B7).
  keepsInspection: (target) => plotRef.value?.contains(target) ?? false,
  pointRows: () => !vertical.value,
  move: ({ series, points }, { seriesIndex, pointIndex }, move) => {
    if (vertical.value)
      return applyMove(
        { seriesIndex, pointIndex },
        move,
        series.length,
        points.length,
      )
    // Moves are named for series rows; with point rows the axes swap.
    const next = applyMove(
      { seriesIndex: pointIndex, pointIndex: seriesIndex },
      move,
      points.length,
      series.length,
    )
    return { seriesIndex: next.pointIndex, pointIndex: next.seriesIndex }
  },
})

// ---- Drawing ---------------------------------------------------------------------------

const gridStyle = computed((): CSSProperties => {
  const { region, width, height } = plan.value.frame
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
  const { frame, readoutHeight } = plan.value
  return {
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: percent(readoutHeight, frame.height),
  }
})

// ---- Readout ---------------------------------------------------------------------------

const readout = computed(() => {
  const slot = inspected.value
  if (!slot) return undefined
  const point = index.value.points[slot.pointIndex]
  const active = index.value.series[slot.seriesIndex]
  const stack = stacks.value[slot.pointIndex]
  if (!point || !active || !stack) return undefined
  const rows = seriesModels.value.flatMap(
    (
      { series, seriesIndex, pattern },
      rowIndex,
    ): BarChartReadoutRow<TSeries>[] => {
      const cell = cells.value[rowIndex]?.[slot.pointIndex]
      return cell
        ? [
            {
              series,
              seriesIndex,
              value: cell.observation.value,
              text: cell.valueText,
              share: cell.share,
              pattern,
            },
          ]
        : []
    },
  )
  const { frame } = plan.value
  // The column's center, or the far end of the row's bar.
  const anchor = frame.place({
    valueStart: frame.valueOffset(stack.high > 0 ? stack.high : stack.low),
    valueSize: 0,
    pointStart: frame.pointCenter(slot.pointIndex),
    pointSize: 0,
  })
  const fraction = frame.width > 0 ? anchor.left / frame.width : 0
  return {
    point,
    rows,
    total: totals.value?.[slot.pointIndex],
    activeSeriesKey: active.key,
    guide: rectPath(
      frame.place({
        valueStart: 0,
        valueSize: frame.valueLength,
        pointStart: slot.pointIndex * frame.space,
        pointSize: frame.space,
      }),
    ),
    side:
      (frame.dir === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
    style: {
      '--ghost-bar-chart-readout-x': `${String(px(fraction * 100))}%`,
    },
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
    point,
    cells: cells.value.flatMap((row) => row[pointIndex] ?? []),
    total: totals.value?.[pointIndex],
  })),
)

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  warnAboutChartData({
    input: () => [props.series, props.points],
    codes: {
      duplicateKey: 'GHOST150',
      duplicateValue: 'GHOST151',
      droppedValue: 'GHOST152',
      outsideDomain: 'GHOST153',
      invalidDomain: 'GHOST154',
    },
    index,
    domain: () => (props.layout === 'percent' ? undefined : props.valueDomain),
    size: ['GhostBarChart', 60],
    isUsableDomain: isBarDomain,
    isOutside: ({ seriesIndex, pointIndex }) =>
      plan.value.segments[pointIndex]?.[seriesIndex]?.clipped ?? false,
  })
  watch(
    () =>
      fullIndex.value.series.find(
        (series, seriesIndex) =>
          seriesIndex >= PATTERN_ORDER.length && series.pattern === undefined,
      )?.key,
    (series) => {
      if (series === undefined) return
      logGhostCode('GHOST155', {
        series,
        count: String(PATTERN_ORDER.length),
      })
    },
    { immediate: true },
  )
  watch(
    () => props.layout === 'percent' && props.valueDomain !== undefined,
    (ignored) => {
      if (ignored) logGhostCode('GHOST156', {})
    },
    { immediate: true },
  )
  watch(
    [() => props.layout, index],
    ([layout, { series, points, values }]) => {
      if (layout !== 'percent') return
      for (const [seriesIndex, row] of values.entries()) {
        const pointIndex = row.findIndex(
          (value) => value !== undefined && value < 0,
        )
        if (pointIndex < 0) continue
        logGhostCode('GHOST157', {
          series: at(series, seriesIndex).key,
          point: at(points, pointIndex).key,
          value: String(row[pointIndex]),
        })
        return
      }
    },
    { immediate: true },
  )
  warnAboutReferences({
    codes: { line: 'GHOST158', band: 'GHOST158', outside: 'GHOST159' },
    lines: () => props.referenceLines,
    bands: () => props.referenceBands,
    domain: () => {
      if (props.layout === 'percent') return SHARE_DOMAIN
      return isBarDomain(props.valueDomain) ? props.valueDomain : undefined
    },
  })
}

// ---- Exposed ---------------------------------------------------------------------------

defineExpose<BarChartExposed>({ focusPoint, focusPlot })
</script>

<template>
  <div
    ref="root"
    class="ghost-bar-chart"
    data-part="root"
    data-ghost-bar-chart
    :data-orientation="orientation"
    :data-bar-layout="props.layout"
    :data-dir="dir"
  >
    <template v-if="!isEmpty">
      <!-- Each sample uses the pattern defined in its series' group below. -->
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
          v-for="entry in legend"
          :key="entry.series.key"
          v-bind="itemAttributes(entry.series)"
          data-part="legend-item"
          :data-series-index="entry.seriesIndex"
          :data-pattern="entry.pattern"
        >
          <svg
            data-part="legend-sample"
            aria-hidden="true"
            focusable="false"
            width="16"
            height="16"
            viewBox="0 0 16 16"
          >
            <!-- A hidden series has no group in the drawing. -->
            <pattern
              v-if="entry.hidden && entry.tile"
              :id="entry.patternId"
              patternUnits="userSpaceOnUse"
              :width="entry.tile.size"
              :height="entry.tile.size"
            >
              <path v-bind="entry.tile.path" />
            </pattern>
            <path
              d="M0.5 0.5H15.5V15.5H0.5Z"
              :fill="entry.fill"
              stroke="currentColor"
            />
          </svg>
          <span dir="auto">{{ entry.series.label }}</span>
        </component>
      </component>
      <GhostVisuallyHidden :id="summaryId" as="div" data-part="summary">
        {{ summary }}
      </GhostVisuallyHidden>
      <div v-if="allHidden" ref="empty" data-part="all-hidden" tabindex="-1">
        {{ emptyText }}
      </div>
      <div
        v-else
        ref="plot"
        data-part="plot"
        style="position: relative"
        @pointerleave="onAreaPointerleave($event)"
      >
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
          <g
            v-for="axis in drawing.axes"
            :key="axis.part"
            :data-part="axis.part"
          >
            <line
              v-for="(line, i) in axis.gridlines"
              :key="i"
              data-part="gridline"
              v-bind="line"
              stroke="currentColor"
              stroke-opacity="0.15"
            />
            <text
              v-for="tick in axis.ticks"
              :key="tick.key"
              data-part="tick"
              v-bind="{ ...axis.label, ...tick.at }"
              fill="currentColor"
            >
              {{ tick.text }}
            </text>
            <text
              v-if="axis.text"
              data-part="axis-title"
              v-bind="axis.title"
              text-anchor="middle"
              fill="currentColor"
            >
              {{ axis.text }}
            </text>
          </g>
          <template
            v-for="{ index: i, band, ...entry } in drawing.bands"
            :key="i"
          >
            <g data-part="reference-band" :data-reference-index="i">
              <path :d="band?.d" fill="currentColor" fill-opacity="0.08" />
              <!-- They show the band where a faint fill does not. -->
              <line
                v-for="(end, endIndex) in band?.ends"
                :key="endIndex"
                v-bind="end"
                stroke="currentColor"
              />
            </g>
            <text
              data-part="reference-band-label"
              :data-reference-index="i"
              v-bind="entry.text"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ entry.label }}
            </text>
          </template>
          <path
            v-if="readout"
            data-part="guide"
            :d="readout.guide"
            fill="currentColor"
            fill-opacity="0.08"
          />
          <g
            v-for="(entry, rowIndex) in seriesModels"
            :key="entry.series.key"
            data-part="series"
            :data-dimmed="dimmed(entry.series.key)"
            :data-series-index="entry.seriesIndex"
            :data-pattern="entry.pattern"
          >
            <pattern
              v-if="entry.tile"
              :id="entry.patternId"
              patternUnits="userSpaceOnUse"
              :width="entry.tile.size"
              :height="entry.tile.size"
            >
              <path v-bind="entry.tile.path" />
            </pattern>
            <path
              v-for="bar in drawing.series[rowIndex]?.bars"
              :key="bar.key"
              data-part="bar"
              :data-point-index="bar.pointIndex"
              :d="bar.d"
              :fill="entry.fill"
              stroke="currentColor"
              :data-activatable="
                cells[rowIndex]?.[bar.pointIndex]?.activatable ? '' : undefined
              "
              :data-inspected="inspectedKey === bar.key ? '' : undefined"
              :data-clipped="bar.clipped ? '' : undefined"
            />
          </g>
          <line
            data-part="baseline"
            v-bind="drawing.baseline"
            stroke="currentColor"
          />
          <path
            v-for="mark in drawing.marks"
            :key="mark.key"
            :data-part="mark.part"
            :d="mark.d"
            :fill="mark.part === 'zero-mark' ? 'currentColor' : 'none'"
            :stroke="mark.part === 'zero-mark' ? 'none' : 'currentColor'"
            stroke-width="2"
            stroke-dasharray="4 3"
          />
          <!-- Over the bars, with a casing that sets a line off from a bar of
               the same color. -->
          <template v-for="entry in drawing.lines" :key="entry.index">
            <line
              data-part="reference-line-casing"
              v-bind="entry.line"
              stroke="Canvas"
              stroke-width="3"
            />
            <line
              data-part="reference-line"
              :data-reference-index="entry.index"
              v-bind="entry.line"
              stroke="currentColor"
              stroke-dasharray="12 4"
            />
            <text
              data-part="reference-label"
              :data-reference-index="entry.index"
              v-bind="entry.text"
              dominant-baseline="middle"
              fill="currentColor"
            >
              {{ entry.label }}
            </text>
          </template>
          <!-- An outline keeps a label readable where a line runs through it. -->
          <text
            v-for="entry in drawing.valueLabels"
            :key="entry.key"
            data-part="value-label"
            :data-series-index="entry.seriesIndex"
            stroke="Canvas"
            stroke-width="3"
            paint-order="stroke"
            :x="entry.x"
            :y="entry.y"
            text-anchor="middle"
            dominant-baseline="middle"
            fill="currentColor"
          >
            {{ entry.text }}
          </text>
        </svg>
        <div data-part="readout-band" :style="bandStyle">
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
              :total="readout.total"
              :active-series-key="readout.activeSeriesKey"
            >
              <div data-part="readout-heading">{{ readout.point.label }}</div>
              <div
                v-for="row in readout.rows"
                :key="row.series.key"
                data-part="readout-row"
                :data-series-index="row.seriesIndex"
                :data-pattern="row.pattern"
              >
                <span dir="auto">{{ row.series.label }}</span>{{ ' '
                }}<span dir="auto">{{ row.text }}</span>
              </div>
              <div
                v-if="readout.total"
                data-part="readout-total"
                :data-incomplete="readout.total.incomplete ? '' : undefined"
              >
                {{ text.total }} {{ readout.total.text }}
              </div>
            </slot>
          </div>
        </div>
        <div
          ref="grid"
          :key="orientation"
          role="grid"
          data-part="grid"
          :aria-label="label"
          aria-readonly="true"
          :aria-rowcount="gridRows.length"
          :aria-colcount="vertical ? index.points.length : index.series.length"
          :aria-describedby="summaryId"
          :data-press-activates="pressActivates ? '' : undefined"
          :style="gridStyle"
          v-on="gridListeners"
        >
          <div
            v-for="(row, rowIndex) in gridRows"
            :key="row.key"
            role="row"
            data-part="row"
            :aria-rowindex="rowIndex + 1"
            :aria-label="row.label"
          >
            <div
              v-for="(cell, columnIndex) in row.cells"
              :key="cell.key"
              :ref="
                cellRef(cell.observation.seriesKey, cell.observation.pointKey)
              "
              role="gridcell"
              data-part="cell"
              :aria-colindex="columnIndex + 1"
              :aria-label="cell.name"
              :aria-current="openedKey === cell.key ? 'true' : undefined"
              :tabindex="tabStopKey === cell.key ? 0 : -1"
              :data-point-index="cell.pointIndex"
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
            <th scope="col">{{ pointLabel ?? text.pointColumn }}</th>
            <th
              v-for="entry in seriesModels"
              :key="entry.series.key"
              scope="col"
            >
              {{ entry.series.label }}
            </th>
            <th v-if="totals" scope="col">{{ text.total }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableRows" :key="row.point.key">
            <th scope="row">
              {{ row.point.label
              }}<template v-if="row.point.description"
                >, {{ row.point.description }}</template
              >
            </th>
            <td v-for="cell in row.cells" :key="cell.key">
              <ChartTableAction
                v-if="cell.activatable"
                :register="
                  tableButtonRef(
                    cell.observation.seriesKey,
                    cell.observation.pointKey,
                  )
                "
                :href="tableHref(cell.observation)"
                :opened="openedKey === cell.key"
                @press="
                  onTableButtonClick(
                    cell.observation.seriesKey,
                    cell.observation.pointKey,
                  )
                "
              >
                {{ cell.valueText
                }}<GhostVisuallyHidden>{{
                  text.tableButtonContext(cell.observation)
                }}</GhostVisuallyHidden>
              </ChartTableAction>
              <template v-else>{{ cell.valueText }}</template>
            </td>
            <td v-if="row.total">{{ row.total.text }}</td>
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
