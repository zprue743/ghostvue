<script
  setup
  lang="ts"
  generic="
    TBar extends BarChartSeries,
    TLine extends LineChartSeries,
    TPoint extends BarChartPoint
  "
>
import {
  isBarDomain,
  layoutMarks,
  layoutSegments,
  missingCell,
  patternTile,
  rectPath,
  segmentPath,
  seriesPattern,
  stackPoints,
  type BarChartFrameOptions,
  asMeasured,
  at,
  indexChart,
  observationAt,
  pathData,
  percent,
  px,
  slotKey,
  tickIndices,
  type ChartIndex,
  DASH_ARRAY,
  isOpenMarker,
  linePath,
  markerPath,
  seriesCues,
  seriesRuns,
  createBarChartFrame,
} from '@ghostvue/core/chart-parts'
import { computed, useTemplateRef, watch, type CSSProperties } from 'vue'

import ChartTableAction from './ChartTableAction.vue'
import { refKey } from './chart-model'
import {
  DEFAULT_COMBO_GEOMETRY,
  comboExtent,
  comboScales,
  createComboRegion,
  defaultComboChartMessages,
  inspectComboAt,
  layoutComboMarks,
  readComboChartGeometry,
  resolveComboPress,
} from './combo-chart-model'
import { logGhostCode } from './dev-codes'
import type {
  BarChartPoint,
  BarChartSeries,
  BarChartTotal,
} from './ghost-bar-chart'
import type {
  GhostComboChartActivation,
  GhostComboChartEmits,
  GhostComboChartExposed,
  GhostComboChartMeasuredObservation,
  GhostComboChartObservation,
  GhostComboChartProps,
  GhostComboChartReadoutRow,
  GhostComboChartSlots,
} from './ghost-combo-chart'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { LineChartSeries } from './ghost-line-chart'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import {
  axisTexts,
  TITLE_SIZE,
  useChartInteraction,
  useChartMeasurement,
  useChartValuesTable,
  warnAboutChartData,
} from './use-chart-interaction'
import { useChartLegend } from './use-chart-legend'
import { useGhostId } from './use-ghost-id'

/*
 * Headless GhostComboChart (docs/components/combo-chart-spec.md): columns and
 * lines over one row of points, built like GhostBarChart. The bars and then the
 * lines are the rows of one grid, so there is one Tab stop, one readout and one
 * table. Both share the region and differ in their value scale only.
 *
 * Native attributes, `class` and `style` fall through to the root.
 */

const props = withDefaults(
  defineProps<
    GhostComboChartProps<TBar, TLine, TPoint> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    barLayout: 'stacked',
    valueAxis: () => ({}),
    lineAxis: undefined,
    totals: undefined,
    pointLabel: undefined,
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

const emit = defineEmits<GhostComboChartEmits<TBar, TLine, TPoint>>()

defineSlots<GhostComboChartSlots<TBar, TLine, TPoint>>()

type Observation = GhostComboChartObservation<TBar, TLine, TPoint>
type Measured = GhostComboChartMeasuredObservation<TBar, TLine, TPoint>

const baseId = useGhostId('ghost-combo-chart')
const summaryId = computed(() => `${baseId.value}-summary`)
const tableId = computed(() => `${baseId.value}-table`)

const rootRef = useTemplateRef<HTMLElement>('root')
const plotRef = useTemplateRef<HTMLElement>('plot')
const gridRef = useTemplateRef<HTMLElement>('grid')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const emptyRef = useTemplateRef<HTMLElement>('empty')
const toggleRef = useTemplateRef<HTMLElement>('toggle')

const configMessages = useConfigMessages('comboChart', () => props.messages)
const text = computed(() => ({
  ...defaultComboChartMessages,
  ...configMessages.value,
}))

// ---- Data ------------------------------------------------------------------------------

/* The bars and then the lines. A key of both lists is a duplicate in the second. */
const fullIndex = computed<ChartIndex<TBar | TLine, TPoint>>(() =>
  indexChart<TBar | TLine, TPoint>(
    [...props.bars, ...props.lines],
    props.points,
  ),
)
const barKeys = computed(() => new Set(props.bars.map(({ key }) => key)))
const kindOf = (seriesKey: string) =>
  barKeys.value.has(seriesKey) ? 'bar' : 'line'
/* The list a record came from is known by its key only, which types cannot say. */
const withKind = <T extends { readonly seriesKey: string }>(record: T) => ({
  kind: kindOf(record.seriesKey),
  ...record,
})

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
} = useChartLegend<TBar | TLine, TPoint>({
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

/* The shown bars as an index of their own, and the values of the shown lines. */
const barIndex = computed<ChartIndex<TBar | TLine, TPoint>>(() => {
  const { series, values } = index.value
  const count = series.filter(({ key }) => kindOf(key) === 'bar').length
  return {
    ...index.value,
    series: series.slice(0, count),
    values: values.slice(0, count),
  }
})
const lineValues = computed(() =>
  index.value.values.slice(barIndex.value.series.length),
)
const stacks = computed(() =>
  stackPoints(barIndex.value, 'vertical', props.barLayout),
)

const locale = useConfigLocale(props)
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const formatFor = (
  axis: typeof props.lineAxis,
  value: number,
  observation?: Measured,
) =>
  axis?.formatValue
    ? axis.formatValue(value, observation)
    : numberFormat.value.format(value)
const formatMeasured = (observation: Measured) =>
  formatFor(
    observation.kind === 'line' && props.lineAxis
      ? props.lineAxis
      : props.valueAxis,
    observation.value,
    observation,
  )
const isActivatable = (observation: Measured) =>
  typeof props.activatable === 'function'
    ? props.activatable(observation)
    : props.activatable
/* Called for activatable values only, and those are measured. */
const tableHref = (observation: Observation) =>
  props.getValueHref?.(observation as Measured)

/* Of the bars, by point; `undefined` when totals are not shown. */
const totals = computed(() => {
  const shown = props.totals ?? props.barLayout !== 'grouped'
  if (!shown || barIndex.value.series.length < 2) return undefined
  const { noData, incompleteTotal } = text.value
  return stacks.value.map(({ total, incomplete }): BarChartTotal => {
    const valueText =
      total === undefined ? noData : formatFor(props.valueAxis, total)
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

const { size, geometry, dir, tickWidths } = useChartMeasurement({
  elements: { root: rootRef, plot: plotRef },
  dir: () => props.dir,
  initialSize: props.initialSize,
  defaultGeometry: DEFAULT_COMBO_GEOMETRY,
  readGeometry: readComboChartGeometry,
  pointLabels: {
    axis: 'axis-point',
    ticks: (): readonly { readonly key: string }[] =>
      drawing.value.axes.at(-1)?.ticks ?? [],
    data: (): unknown => index.value,
  },
  labelAxes: [
    ['--ghost-combo-chart-value-axis-size', '[data-part="axis-value"]'],
    ['--ghost-combo-chart-line-axis-size', '[data-part="axis-line-value"]'],
  ],
  labels: (): string => axisTexts(drawing.value.axes),
  taken: (): number =>
    titleSize(props.valueAxis.label) + titleSize(props.lineAxis?.label),
})

/* Room for an axis title, added to its axis area when one is set. */
const titleSize = (label: string | undefined) =>
  label ? TITLE_SIZE * geometry.value.textScale : 0

const plan = computed(() => {
  const { series, points } = barIndex.value
  const options: BarChartFrameOptions = {
    ...size.value,
    geometry: geometry.value,
    pointTitleSize: titleSize(props.pointLabel),
    valueTitleSize: titleSize(props.valueAxis.label),
    dir: dir.value,
    orientation: 'vertical',
    pointCount: points.length,
    slots: props.barLayout === 'grouped' ? Math.max(1, series.length) : 1,
    tickWidth: (i) => tickWidths.value.get(at(points, i).key) ?? 0,
  }
  const region = createComboRegion(
    options,
    props.lineAxis
      ? geometry.value.lineAxisSize + titleSize(props.lineAxis.label)
      : 0,
  )
  const extent = (own: boolean, lines: boolean) =>
    comboExtent(
      own ? stacks.value : [],
      own ? barIndex.value.values : [],
      lines ? lineValues.value : [],
    )
  const [scale, ownScale] = comboScales(
    [
      {
        extent: extent(true, !props.lineAxis),
        domain: props.valueAxis.domain,
      },
      ...(props.lineAxis
        ? [{ extent: extent(false, true), domain: props.lineAxis.domain }]
        : []),
    ],
    region.height,
    geometry.value.textScale,
  )
  // There is always one axis; the check is for the type only.
  if (!scale) throw new RangeError('No axis')
  const lineScale = ownScale ?? scale
  const frame = createBarChartFrame(options, region, scale.domain)
  const lineFrame = createBarChartFrame(
    { ...options, slots: 1 },
    region,
    lineScale.domain,
  )
  const segments = layoutSegments(frame, stacks.value)
  return {
    frame,
    lineFrame,
    scale,
    lineScale,
    segments,
    marks: layoutComboMarks(
      frame,
      segments,
      series.length,
      lineFrame,
      lineValues.value,
    ),
  }
})

// ---- Rows and cells --------------------------------------------------------------------

/* Every series, for the legend. The place in both lists decides the color, and the
 * place in its own list the other cues. */
const legend = computed(() => {
  const { series } = fullIndex.value
  const barCount = barKeys.value.size
  return series.map((entry, seriesIndex) => {
    const shared = {
      key: entry.key,
      seriesIndex,
      hidden: !index.value.seriesPosition.has(entry.key),
      label: entry.label,
    }
    if (seriesIndex < barCount) {
      const pattern = seriesPattern(entry, seriesIndex)
      const tile = patternTile(pattern)
      const patternId = `${baseId.value}-pattern-${String(seriesIndex)}`
      return {
        ...shared,
        kind: 'bar' as const,
        series: entry as TBar,
        cues: { pattern },
        patternId,
        tile,
        fill: tile ? `url(#${patternId})` : 'currentColor',
      }
    }
    const axis = props.lineAxis?.label
    return {
      ...shared,
      kind: 'line' as const,
      label: axis ? text.value.legendItem(entry.label, axis) : entry.label,
      series: entry as TLine,
      cues: seriesCues(entry, seriesIndex - barCount),
    }
  })
})

interface CellModel {
  readonly key: string
  readonly pointIndex: number
  readonly observation: Observation
  readonly valueText: string
  readonly name: string
  readonly activatable: boolean
  readonly style: Record<string, string>
}

/* The shown series in step with `index`, with their cells. */
const rows = computed(() => {
  const idx = index.value
  const { frame, lineFrame, marks } = plan.value
  const { region } = frame
  const messages = text.value
  return legend.value
    .filter(({ hidden }) => !hidden)
    .map((entry, rowIndex) => ({
      ...entry,
      cells: idx.points.map((point, pointIndex): CellModel => {
        const slot = observationAt(idx, rowIndex, pointIndex)
        const observation = withKind(slot) as Observation
        const value = asMeasured(slot)
        const measured = value && (withKind(value) as Measured)
        const valueText = measured ? formatMeasured(measured) : messages.noData
        const isBar = entry.kind === 'bar'
        const box = frame.place(
          marks[rowIndex]?.[pointIndex]?.cell ??
            (isBar
              ? missingCell(frame, pointIndex, rowIndex)
              : missingCell(lineFrame, pointIndex)),
        )
        return {
          key: slotKey(entry.key, point.key),
          pointIndex,
          observation,
          valueText,
          name: messages.cellName(
            observation,
            valueText,
            isBar ? totals.value?.[pointIndex] : undefined,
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
    }))
})

const summary = computed(() => {
  const messages = text.value
  const shown = rows.value
  return [
    // With every series hidden, the text in place of the grid says so.
    !allHidden.value &&
      messages.summary({
        bars: shown.flatMap((row) => (row.kind === 'bar' ? [row.series] : [])),
        lines: shown.flatMap((row) =>
          row.kind === 'line' ? [row.series] : [],
        ),
        points: index.value.points,
      }),
    shown.some((row) => row.cells.some((cell) => cell.activatable)) &&
      messages.activateHint,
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
} = useChartInteraction<TBar | TLine, TPoint>({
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
  inspectAt: (x, y) => inspectComboAt(plan.value.frame, plan.value.marks, x, y),
  resolvePress: (x, y, focused, touch) =>
    resolveComboPress(plan.value.frame, plan.value.marks, x, y, focused, touch),
  isActivatable: (observation) =>
    isActivatable(withKind(observation) as Measured),
  messages: () => ({
    empty: emptyText.value,
    noDataToOpen: (observation) =>
      text.value.noDataToOpen(withKind(observation) as Observation),
    notOpenable: (observation) =>
      text.value.notOpenable(withKind(observation) as Observation),
  }),
  onActivate: (activation) => {
    emit(
      'activate',
      withKind(activation) as GhostComboChartActivation<TBar, TLine, TPoint>,
    )
  },
  linkedPoint: () => props.linkedPoint,
  onInspect: (ref) => {
    emit('inspect', ref)
  },
  // Leaving the grid sideways and then going up reaches the readout.
  keepsInspection: (target) => plotRef.value?.contains(target) ?? false,
})

// ---- Drawing ---------------------------------------------------------------------------

const drawing = computed(() => {
  const { frame, lineFrame, scale, lineScale, segments, marks } = plan.value
  const { textScale, tickSpacing } = geometry.value
  const titleInset = 10 * textScale
  const { region } = frame
  const rtl = frame.dir === 'rtl'
  const right = region.left + region.width
  const bottom = region.top + region.height
  const valueY = (own: typeof frame, value: number) =>
    px(bottom - own.valueOffset(value))
  const across = (value: number) => {
    const y = valueY(frame, value)
    return { x1: px(region.left), x2: px(right), y1: y, y2: y }
  }

  /* A value axis beside the region, on the left or on the right of the page. */
  const beside = (
    part: string,
    onLeft: boolean,
    title: string | undefined,
    own: typeof frame,
    ticks: readonly number[],
    axis: typeof props.lineAxis,
  ) => {
    const titleX = px(onLeft ? titleInset : frame.width - titleInset)
    const middleY = px(region.top + region.height / 2)
    return {
      part,
      gridlines: part === 'axis-value' ? ticks.map(across) : [],
      ticks: ticks.map((value) => ({
        key: String(value),
        text: formatFor(axis, value),
        x: px(onLeft ? region.left - 6 : right + 6),
        y: valueY(own, value),
        'text-anchor': onLeft ? 'end' : 'start',
        'dominant-baseline': 'middle',
      })),
      title: title && {
        text: title,
        x: titleX,
        y: middleY,
        'dominant-baseline': 'middle',
        transform: `rotate(${onLeft ? '-90' : '90'} ${String(titleX)} ${String(middleY)})`,
      },
    }
  }
  const axes = [
    beside(
      'axis-value',
      !rtl,
      props.valueAxis.label,
      frame,
      scale.ticks,
      props.valueAxis,
    ),
    ...(props.lineAxis
      ? [
          beside(
            'axis-line-value',
            rtl,
            props.lineAxis.label,
            lineFrame,
            lineScale.ticks,
            props.lineAxis,
          ),
        ]
      : []),
    {
      part: 'axis-point',
      gridlines: [],
      ticks: tickIndices(frame.pointCount, frame.space, tickSpacing).flatMap(
        (pointIndex) => {
          const point = index.value.points[pointIndex]
          return point
            ? [
                {
                  key: point.key,
                  text: point.label,
                  x: pointX(pointIndex),
                  y: px(bottom + 16 * textScale),
                  'text-anchor': 'middle',
                },
              ]
            : []
        },
      ),
      title: props.pointLabel && {
        text: props.pointLabel,
        x: px(region.left + region.width / 2),
        y: px(bottom + (16 + TITLE_SIZE) * textScale),
      },
    },
  ]

  const bars = rows.value.flatMap((row, rowIndex) =>
    row.kind === 'bar'
      ? [
          {
            ...row,
            paths: row.cells.flatMap((cell) => {
              const segment = segments[cell.pointIndex]?.[rowIndex]
              return segment && segment.length > 0
                ? [
                    {
                      cell,
                      clipped: segment.clipped,
                      d: segmentPath(frame, cell.pointIndex, segment, rowIndex),
                    },
                  ]
                : []
            }),
          },
        ]
      : [],
  )
  const lines = rows.value.flatMap((row, rowIndex) => {
    if (row.kind === 'bar') return []
    const values = index.value.values[rowIndex] ?? []
    const { marker, dash } = row.cues
    const center = (pointIndex: number) => ({
      x: pointX(pointIndex),
      y: valueY(lineFrame, values[pointIndex] ?? 0),
    })
    const runs = seriesRuns(values)
    return [
      {
        ...row,
        dashArray: DASH_ARRAY[dash],
        open: isOpenMarker(marker),
        paths: runs
          .filter((run) => run.length > 1)
          .map((run) => linePath(run.map(center), false)),
        markers: runs.flatMap((run) =>
          run.flatMap((pointIndex) => {
            const cell = row.cells[pointIndex]
            const { x, y } = center(pointIndex)
            return cell
              ? [
                  {
                    cell,
                    d: markerPath(marker, x, y),
                    isolated: run.length === 1,
                    clipped: marks[rowIndex]?.[pointIndex]?.clipped,
                  },
                ]
              : []
          }),
        ),
      },
    ]
  })

  return {
    viewBox: pathData(0, 0, frame.width, frame.height),
    axes,
    bars,
    lines,
    baseline: across(0),
    marks:
      bars.length > 0
        ? layoutMarks(
            frame,
            stacks.value,
            barIndex.value,
            props.barLayout === 'grouped',
          )
        : [],
  }
})

function pointX(pointIndex: number): number {
  const { frame } = plan.value
  return px(
    frame.place({
      valueStart: 0,
      valueSize: 0,
      pointStart: frame.pointCenter(pointIndex),
      pointSize: 0,
    }).left,
  )
}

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
  const { region, height } = plan.value.frame
  return {
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: percent(region.top, height),
  }
})

// ---- Readout ---------------------------------------------------------------------------

const readout = computed(() => {
  const slot = inspected.value
  if (!slot) return undefined
  const { pointIndex } = slot
  const point = index.value.points[pointIndex]
  const active = index.value.series[slot.seriesIndex]
  if (!point || !active) return undefined
  const { frame } = plan.value
  const fraction = frame.width > 0 ? pointX(pointIndex) / frame.width : 0
  return {
    point,
    rows: rows.value.map(
      ({ kind, series, seriesIndex, cues, cells }) =>
        ({
          kind,
          series,
          seriesIndex,
          value: cells[pointIndex]?.observation.value,
          text: cells[pointIndex]?.valueText ?? text.value.noData,
          ...cues,
        }) as GhostComboChartReadoutRow<TBar, TLine>,
    ),
    total: totals.value?.[pointIndex],
    activeSeriesKey: active.key,
    guide: rectPath(
      frame.place({
        valueStart: 0,
        valueSize: frame.valueLength,
        pointStart: pointIndex * frame.space,
        pointSize: frame.space,
      }),
    ),
    side:
      (frame.dir === 'rtl' ? 1 - fraction : fraction) <= 0.5 ? 'start' : 'end',
    style: {
      '--ghost-combo-chart-readout-x': `${String(px(fraction * 100))}%`,
    },
  }
})

/* The total stands after the bars, so it is not read as a sum of everything. */
const readoutParts = computed(() => {
  const { rows: all = [], total } = readout.value ?? {}
  const bars = all.filter(({ kind }) => kind === 'bar')
  return [
    ...bars.map((row) => ({ row })),
    ...(total ? [{ total }] : []),
    ...all.slice(bars.length).map((row) => ({ row })),
  ]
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

/* Column headers and the cells of each point, with the total after the bars. */
const table = computed(() => {
  const barCount = barIndex.value.series.length
  const withTotal = <T,>(entries: readonly T[], total: T) =>
    totals.value
      ? [...entries.slice(0, barCount), total, ...entries.slice(barCount)]
      : entries
  return {
    heads: withTotal(
      rows.value.map(({ key, series }) => ({ key, label: series.label })),
      { key: '', label: text.value.total },
    ),
    rows: index.value.points.map((point, pointIndex) => ({
      point,
      cells: withTotal<{ key: string; cell?: CellModel; text: string }>(
        rows.value.flatMap(({ cells }) => {
          const cell = cells[pointIndex]
          return cell ? [{ key: cell.key, cell, text: cell.valueText }] : []
        }),
        { key: '', text: totals.value?.[pointIndex]?.text ?? '' },
      ),
    })),
  }
})

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  const codes = {
    duplicateKey: 'GHOST243',
    duplicateValue: 'GHOST244',
    droppedValue: 'GHOST245',
    outsideDomain: 'GHOST246',
    invalidDomain: 'GHOST247',
  } as const
  const clippedOn = (axis: 'valueAxis' | 'lineAxis') => ({
    codes,
    domain: () => props[axis]?.domain,
    isUsableDomain: isBarDomain,
    isOutside: ({
      seriesIndex,
      pointIndex,
    }: {
      seriesIndex: number
      pointIndex: number
    }) => {
      const mark = plan.value.marks[seriesIndex]?.[pointIndex]
      const own = mark?.kind === 'line' && props.lineAxis
      return mark?.clipped === true && (axis === 'lineAxis') === Boolean(own)
    },
  })
  warnAboutChartData({
    index,
    input: () => [[...props.bars, ...props.lines], props.points],
    size: ['GhostComboChart', 60],
    ...clippedOn('valueAxis'),
  })
  warnAboutChartData({ index, ...clippedOn('lineAxis') })
  watch(
    () => {
      const { scale, lineScale } = plan.value
      return JSON.stringify(
        Object.entries({ valueAxis: scale, lineAxis: lineScale })
          .filter(([, { extended }]) => extended)
          .map(([axis, { domain }]) => [axis, ...domain]),
      )
    },
    (extended) => {
      for (const [axis, low, high] of JSON.parse(extended) as unknown[][])
        logGhostCode('GHOST248', {
          axis: String(axis),
          low: String(low),
          high: String(high),
        })
    },
    { immediate: true },
  )
  watch(
    () =>
      props.lineAxis &&
      // An empty title is left out on purpose, as on a phone.
      (['valueAxis', 'lineAxis'] as const).find(
        (axis) => props[axis]?.label === undefined,
      ),
    (axis) => {
      if (axis) logGhostCode('GHOST249', { axis })
    },
    { immediate: true },
  )
}

// ---- Exposed ---------------------------------------------------------------------------

defineExpose<GhostComboChartExposed>({ focusPoint, focusPlot })
</script>

<template>
  <div
    ref="root"
    class="ghost-combo-chart"
    data-part="root"
    data-ghost-combo-chart
    :data-bar-layout="barLayout"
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
          v-for="entry in legend"
          :key="entry.key"
          v-bind="itemAttributes(entry.series)"
          data-part="legend-item"
          :data-kind="entry.kind"
          :data-series-index="entry.seriesIndex"
          :data-pattern="entry.kind === 'bar' ? entry.cues.pattern : undefined"
          :data-marker="entry.kind === 'line' ? entry.cues.marker : undefined"
          :data-dash="entry.kind === 'line' ? entry.cues.dash : undefined"
        >
          <!-- Uses the pattern defined in its series' group below. -->
          <svg
            v-if="entry.kind === 'bar'"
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
          <svg
            v-else
            data-part="legend-sample"
            aria-hidden="true"
            focusable="false"
            width="28"
            height="12"
            viewBox="0 0 28 12"
          >
            <path
              d="M0 6H28"
              stroke="currentColor"
              stroke-width="2"
              :stroke-dasharray="DASH_ARRAY[entry.cues.dash]"
            />
            <path
              :d="markerPath(entry.cues.marker, 14, 6)"
              :fill="isOpenMarker(entry.cues.marker) ? 'none' : 'currentColor'"
              stroke="currentColor"
              stroke-width="1.5"
            />
          </svg>
          <span dir="auto">{{ entry.label }}</span>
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
        @pointerleave="onAreaPointerleave"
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
              v-for="{ key, text: tickText, ...tick } in axis.ticks"
              :key="key"
              data-part="tick"
              v-bind="tick"
              fill="currentColor"
            >
              {{ tickText }}
            </text>
            <text
              v-if="axis.title"
              data-part="axis-title"
              v-bind="{ ...axis.title, text: undefined }"
              text-anchor="middle"
              fill="currentColor"
            >
              {{ axis.title.text }}
            </text>
          </g>
          <path
            v-if="readout"
            data-part="guide"
            :d="readout.guide"
            fill="currentColor"
            fill-opacity="0.08"
          />
          <g
            v-for="entry in drawing.bars"
            :key="entry.key"
            data-part="series"
            data-kind="bar"
            :data-dimmed="dimmed(entry.key)"
            :data-series-index="entry.seriesIndex"
            :data-pattern="entry.cues.pattern"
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
              v-for="{ cell, d, clipped } in entry.paths"
              :key="cell.key"
              data-part="bar"
              :data-point-index="cell.pointIndex"
              :d="d"
              :fill="entry.fill"
              stroke="currentColor"
              :data-activatable="cell.activatable ? '' : undefined"
              :data-inspected="inspectedKey === cell.key ? '' : undefined"
              :data-clipped="clipped ? '' : undefined"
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
          <!-- The casings set a line off from a bar of the same color. -->
          <g
            v-for="entry in drawing.lines"
            :key="entry.key"
            data-part="series"
            data-kind="line"
            :data-dimmed="dimmed(entry.key)"
            :data-series-index="entry.seriesIndex"
            :data-marker="entry.cues.marker"
            :data-dash="entry.cues.dash"
            fill="none"
            stroke-linejoin="round"
            stroke-linecap="round"
          >
            <path
              v-for="(d, i) in entry.paths"
              :key="`casing-${i}`"
              data-part="line-casing"
              :d="d"
              stroke="Canvas"
              stroke-width="4"
            />
            <path
              v-for="(d, i) in entry.paths"
              :key="i"
              data-part="line"
              :d="d"
              stroke="currentColor"
              stroke-width="2"
              :stroke-dasharray="entry.dashArray"
            />
            <template
              v-for="{ cell, d, isolated, clipped } in entry.markers"
              :key="cell.key"
            >
              <path
                data-part="marker-casing"
                :d="d"
                fill="Canvas"
                stroke="Canvas"
                stroke-width="3.5"
              />
              <path
                data-part="marker"
                :data-point-index="cell.pointIndex"
                :d="d"
                :fill="entry.open ? 'none' : 'currentColor'"
                stroke="currentColor"
                stroke-width="1.5"
                :data-activatable="cell.activatable ? '' : undefined"
                :data-inspected="inspectedKey === cell.key ? '' : undefined"
                :data-isolated="isolated ? '' : undefined"
                :data-clipped="clipped ? '' : undefined"
              />
            </template>
          </g>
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
              <template v-for="(entry, i) in readoutParts" :key="i">
                <div
                  v-if="'row' in entry"
                  data-part="readout-row"
                  :data-kind="entry.row.kind"
                  :data-series-index="entry.row.seriesIndex"
                  :data-pattern="
                    entry.row.kind === 'bar' ? entry.row.pattern : undefined
                  "
                  :data-marker="
                    entry.row.kind === 'line' ? entry.row.marker : undefined
                  "
                  :data-dash="
                    entry.row.kind === 'line' ? entry.row.dash : undefined
                  "
                >
                  <span dir="auto">{{ entry.row.series.label }}</span>{{ ' '
                  }}<span dir="auto">{{ entry.row.text }}</span>
                </div>
                <div
                  v-else
                  data-part="readout-total"
                  :data-incomplete="entry.total.incomplete ? '' : undefined"
                >
                  {{ text.total }} {{ entry.total.text }}
                </div>
              </template>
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
            :data-kind="row.kind"
            :aria-rowindex="rowIndex + 1"
            :aria-label="row.series.label"
          >
            <div
              v-for="cell in row.cells"
              :key="cell.key"
              :ref="cellRef(row.key, cell.observation.pointKey)"
              role="gridcell"
              data-part="cell"
              :aria-colindex="cell.pointIndex + 1"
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
            <th scope="col">{{ pointLabel ?? text.pointColumn }}</th>
            <th v-for="head in table.heads" :key="head.key" scope="col">
              {{ head.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row.point.key">
            <th scope="row">
              {{ row.point.label
              }}<template v-if="row.point.description"
                >, {{ row.point.description }}</template
              >
            </th>
            <td v-for="{ key, cell, text: value } in row.cells" :key="key">
              <ChartTableAction
                v-if="cell?.activatable"
                :register="
                  tableButtonRef(
                    cell.observation.seriesKey,
                    cell.observation.pointKey,
                  )
                "
                :href="tableHref(cell.observation)"
                :opened="openedKey === key"
                @press="
                  onTableButtonClick(
                    cell.observation.seriesKey,
                    cell.observation.pointKey,
                  )
                "
              >
                {{ value
                }}<GhostVisuallyHidden>{{
                  text.tableButtonContext(cell.observation)
                }}</GhostVisuallyHidden>
              </ChartTableAction>
              <template v-else>{{ value }}</template>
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
