<script
  setup
  lang="ts"
  generic="TSeries extends LineChartSeries, TPoint extends LineChartPoint"
>
/*
 * vue-eslint-parser types the SFC generics as their constraints, which equal
 * the public types' defaults, so this rule reads every `<TSeries, TPoint>`
 * argument below as redundant. Its autofix would erase the generics and
 * collapse every consumer's records to the base types.
 */
/* eslint-disable @typescript-eslint/no-unnecessary-type-arguments */
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostLineChartEmits,
  GhostLineChartProps,
  GhostLineChartSlots,
  LineChartActivation,
  LineChartDash,
  LineChartDirection,
  LineChartExposed,
  LineChartFocusOptions,
  LineChartMarker,
  LineChartMeasuredObservation,
  LineChartObservation,
  LineChartPoint,
  LineChartPointRef,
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
  PRESS_SLOP,
  applyMove,
  computeYScale,
  createFrame,
  indexLineChart,
  insideMarkerBox,
  inspectAt,
  isOpenMarker,
  isValidDomain,
  markerPath,
  pathData,
  moveForKey,
  observationAt,
  placeDirectLabels,
  px,
  readGeometry,
  repairTabStop,
  resolveLineChartMessages,
  resolvePress,
  seriesCues,
  seriesRuns,
  slotStop,
  xTickIndices,
  type LineChartGeometry,
  type LineChartIndex,
  type LineChartSlot,
  type LineChartTabStop,
} from './line-chart-model'
import { useControllableState } from './use-controllable-state'
import { useEscapeDismissableLayer } from './use-dismissable-layer'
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
    formatValue: undefined,
    locale: 'en-US',
    dir: undefined,
    activatable: false,
    openedPoint: undefined,
    directLabels: 'auto',
    narrowBelow: 480,
    valuesTable: 'toggle',
    valuesTableOpen: undefined,
    initialSize: () => ({ width: 640, height: 320 }),
    messages: undefined,
  },
)

const emit = defineEmits<GhostLineChartEmits<TSeries, TPoint>>()

defineSlots<GhostLineChartSlots<TSeries, TPoint>>()

const baseId = useGhostId('ghost-line-chart')
const summaryId = computed(() => `${baseId.value}-summary`)
const tableId = computed(() => `${baseId.value}-table`)

const plotRef = useTemplateRef<HTMLElement>('plot')
const gridRef = useTemplateRef<HTMLElement>('grid')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const emptyRef = useTemplateRef<HTMLElement>('empty')
const rootRef = useTemplateRef<HTMLElement>('root')
const bandRef = useTemplateRef<HTMLElement>('band')

const text = computed(() => resolveLineChartMessages(props.messages))

// ---- Data ------------------------------------------------------------------------------

const index = computed<LineChartIndex<TSeries, TPoint>>(() =>
  indexLineChart<TSeries, TPoint>(props.series, props.points),
)
const isEmpty = computed(
  () => index.value.series.length === 0 || index.value.points.length === 0,
)

/*
 * The index the DOM currently shows. `focusPoint` resolves against it, so a
 * call in the same tick as a prop change sees what is rendered, as the spec
 * requires; it is replaced after each render.
 */
let renderedIndex: LineChartIndex<TSeries, TPoint> = index.value

const numberFormat = computed(() => new Intl.NumberFormat(props.locale))

function formatMeasured(
  observation: LineChartMeasuredObservation<TSeries, TPoint>,
): string {
  return props.formatValue
    ? props.formatValue(observation.value, observation)
    : numberFormat.value.format(observation.value)
}

function formatTick(value: number): string {
  return props.formatValue
    ? props.formatValue(value)
    : numberFormat.value.format(value)
}

function asMeasured(
  observation: LineChartObservation<TSeries, TPoint>,
): LineChartMeasuredObservation<TSeries, TPoint> | undefined {
  const { value } = observation
  return value === undefined ? undefined : { ...observation, value }
}

function isActivatable(
  observation: LineChartMeasuredObservation<TSeries, TPoint>,
): boolean {
  const { activatable } = props
  return typeof activatable === 'function'
    ? activatable(observation)
    : activatable
}

function slotKey(seriesKey: string, pointKey: string): string {
  return JSON.stringify([seriesKey, pointKey])
}

// ---- Size, geometry and direction ------------------------------------------------------

const size = shallowRef({
  width: props.initialSize.width,
  height: props.initialSize.height,
})
const geometry = shallowRef<LineChartGeometry>(DEFAULT_GEOMETRY)
// Server markup is LTR; the browser reads the computed direction after mount.
const measuredDir = shallowRef<LineChartDirection>('ltr')
const dir = computed<LineChartDirection>(() => props.dir ?? measuredDir.value)

const layoutMode = computed(() =>
  size.value.width < props.narrowBelow ? 'narrow' : 'wide',
)
const showDirectLabels = computed(
  () =>
    props.directLabels === 'always' ||
    (props.directLabels === 'auto' && layoutMode.value === 'wide'),
)

/* Room for the axis titles, added to the axis areas when a title is set. */
const TITLE_SIZE = 16

const frame = computed(() => {
  const base = geometry.value
  const withTitles: LineChartGeometry = {
    ...base,
    yAxisWidth: base.yAxisWidth + (props.yLabel ? TITLE_SIZE : 0),
    xAxisHeight: base.xAxisHeight + (props.xLabel ? TITLE_SIZE : 0),
  }
  const { width, height } = size.value
  const regionHeight = Math.max(
    0,
    height - withTitles.readoutBandHeight - withTitles.xAxisHeight,
  )
  const scale = computeYScale(index.value.values, props.yDomain, regionHeight)
  const layout = createFrame({
    width,
    height,
    geometry: withTitles,
    dir: dir.value,
    directLabels: showDirectLabels.value,
    pointCount: index.value.points.length,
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
  readonly seriesIndex: number
  readonly marker: LineChartMarker
  readonly dash: LineChartDash
  readonly cells: readonly CellModel[]
}

function percent(value: number, total: number): string {
  return total > 0 ? `${String(px((value / total) * 100))}%` : '0%'
}

const rows = computed<RowModel[]>(() => {
  const idx = index.value
  const { layout } = frame.value
  const { region } = layout
  const centers = markers.value
  const messages = text.value
  const missingWidth = Math.max(MARKER_BOX, layout.step)
  return idx.series.map((series, seriesIndex) => {
    const cues = seriesCues(series, seriesIndex)
    const cells = idx.points.map((point, pointIndex): CellModel => {
      const observation = observationAt(idx, seriesIndex, pointIndex)
      const measured = asMeasured(observation)
      const valueText = measured ? formatMeasured(measured) : messages.noData
      const center = centers[seriesIndex]?.[pointIndex]
      const box = center
        ? {
            left: center.x - MARKER_BOX / 2,
            top: center.y - MARKER_BOX / 2,
            width: MARKER_BOX,
            height: MARKER_BOX,
          }
        : {
            left: layout.x(pointIndex) - missingWidth / 2,
            top: region.top,
            width: missingWidth,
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
      marker: cues.marker,
      dash: cues.dash,
      cells,
    }
  })
})

const anyActivatable = computed(() =>
  rows.value.some((row) => row.cells.some((cell) => cell.activatable)),
)

const summaryText = computed(() => {
  const summary = text.value.summary({
    series: index.value.series,
    points: index.value.points,
  })
  return anyActivatable.value
    ? `${summary} ${text.value.activateHint}`
    : summary
})

const openedKey = computed(() =>
  props.openedPoint
    ? slotKey(props.openedPoint.seriesKey, props.openedPoint.pointKey)
    : undefined,
)

// ---- Drawing ---------------------------------------------------------------------------

const drawing = computed(() => {
  const { layout, scale } = frame.value
  const { region } = layout
  const idx = index.value
  const centers = markers.value
  const rtl = layout.dir === 'rtl'
  const regionRight = region.left + region.width
  const regionBottom = region.top + region.height
  const axisStart = rtl ? regionRight : region.left

  const yTicks = scale.ticks.map((value) => ({
    key: String(value),
    y: px(layout.y(value).y),
    text: formatTick(value),
  }))
  const xTicks = xTickIndices(
    idx.points.length,
    layout.step,
    frame.value.geometry.tickSpacing,
  ).flatMap((pointIndex) => {
    const point = idx.points[pointIndex]
    return point
      ? [{ key: point.key, x: px(layout.x(pointIndex)), text: point.label }]
      : []
  })

  const [low, high] = scale.domain
  const baselineValue = low <= 0 && high >= 0 ? 0 : low

  const series = rows.value.map((row) => {
    const runs = seriesRuns(idx.values[row.seriesIndex] ?? [])
    const lines = runs
      .filter((run) => run.length > 1)
      .map((run) =>
        pathData(
          ...run.flatMap((pointIndex, i) => {
            const center = centers[row.seriesIndex]?.[pointIndex]
            return center ? [i === 0 ? 'M' : 'L', center.x, center.y] : []
          }),
        ),
      )
    const isolated = new Set(
      runs.filter((run) => run.length === 1).map((run) => run[0]),
    )
    const points = row.cells.flatMap((cell, pointIndex) => {
      const center = centers[row.seriesIndex]?.[pointIndex]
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
      key: row.key,
      seriesIndex: row.seriesIndex,
      marker: row.marker,
      dash: row.dash,
      dashArray: DASH_ARRAY[row.dash],
      open: isOpenMarker(row.marker),
      lines,
      points,
    }
  })

  const labelInputs = showDirectLabels.value
    ? rows.value.flatMap((row) => {
        const rowCenters = centers[row.seriesIndex] ?? []
        for (let p = rowCenters.length - 1; p >= 0; p--) {
          const center = rowCenters[p]
          if (center) return [{ row, x: center.x, y: center.y }]
        }
        return []
      })
    : []
  const placed = placeDirectLabels(
    labelInputs.map((label) => ({
      seriesIndex: label.row.seriesIndex,
      y: label.y,
    })),
    DIRECT_LABEL_LINE_HEIGHT,
    region.top,
    regionBottom,
  )
  const directLabels = labelInputs.map((label) => ({
    key: label.row.key,
    seriesIndex: label.row.seriesIndex,
    marker: label.row.marker,
    dash: label.row.dash,
    x: px(rtl ? label.x - 8 : label.x + 8),
    y: px(placed.get(label.row.seriesIndex) ?? label.y),
    anchor: rtl ? 'end' : 'start',
    text: label.row.series.label,
  }))

  return {
    width: layout.width,
    height: layout.height,
    viewBox: pathData(0, 0, layout.width, layout.height),
    region,
    regionRight,
    regionBottom,
    rtl,
    yTickX: px(rtl ? regionRight + 6 : region.left - 6),
    yTickAnchor: rtl ? 'start' : 'end',
    yTicks,
    xTickY: px(regionBottom + 16),
    xTicks,
    axisStart: px(axisStart),
    baselineY: px(layout.y(baselineValue).y),
    yTitle: props.yLabel
      ? {
          x: px(rtl ? layout.width - 10 : 10),
          y: px(region.top + region.height / 2),
          rotate: rtl ? 90 : -90,
        }
      : undefined,
    xTitle: props.xLabel
      ? {
          x: px(region.left + region.width / 2),
          y: px(regionBottom + 16 + TITLE_SIZE),
        }
      : undefined,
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
  const { height } = frame.value.layout
  return {
    position: 'absolute',
    left: '0',
    right: '0',
    top: '0',
    height: percent(frame.value.layout.region.top, height),
  }
})

// ---- Tab stop and focus ----------------------------------------------------------------

const tabStop = shallowRef<LineChartTabStop | undefined>(
  repairTabStop(undefined, index.value),
)
const plotFocused = shallowRef(false)
const focusVisibleKey = shallowRef<string | undefined>()

const tabStopKey = computed(() =>
  tabStop.value
    ? slotKey(tabStop.value.seriesKey, tabStop.value.pointKey)
    : undefined,
)

/* Elements by slot key, and the reverse, kept by per-key ref callbacks. */
const cellElements = new Map<string, HTMLElement>()
const cellSlots = new WeakMap<HTMLElement, { s: string; p: string }>()
const tableButtons = new Map<string, HTMLElement>()
const refCallbacks = new Map<string, (element: unknown) => void>()

function elementRef(
  registry: Map<string, HTMLElement>,
  prefix: string,
  seriesKey: string,
  pointKey: string,
): (element: unknown) => void {
  const key = slotKey(seriesKey, pointKey)
  const cacheKey = `${prefix}${key}`
  let callback = refCallbacks.get(cacheKey)
  if (!callback) {
    callback = (element: unknown) => {
      if (element instanceof HTMLElement) {
        registry.set(key, element)
        cellSlots.set(element, { s: seriesKey, p: pointKey })
      } else {
        registry.delete(key)
      }
    }
    refCallbacks.set(cacheKey, callback)
  }
  return callback
}

const cellRef = (seriesKey: string, pointKey: string) =>
  elementRef(cellElements, 'cell', seriesKey, pointKey)
const tableButtonRef = (seriesKey: string, pointKey: string) =>
  elementRef(tableButtons, 'button', seriesKey, pointKey)

function activeElement(): Element | null {
  return typeof document === 'undefined' ? null : document.activeElement
}

function focusElement(element: HTMLElement | undefined | null): boolean {
  if (!element) return false
  element.focus({ preventScroll: true })
  return true
}

function stopAt(
  idx: LineChartIndex<TSeries, TPoint>,
  slot: LineChartSlot,
): LineChartTabStop {
  return slotStop(idx, slot.seriesIndex, slot.pointIndex)
}

/** Focuses a rendered slot and makes it the Tab stop. */
function focusSlot(slot: LineChartSlot): boolean {
  const stop = stopAt(renderedIndex, slot)
  const element = cellElements.get(slotKey(stop.seriesKey, stop.pointKey))
  if (!element) return false
  tabStop.value = stop
  return focusElement(element)
}

function renderedSlot(ref: LineChartPointRef): LineChartSlot | undefined {
  const seriesIndex = renderedIndex.seriesPosition.get(ref.seriesKey)
  const pointIndex = renderedIndex.pointPosition.get(ref.pointKey)
  if (seriesIndex === undefined || pointIndex === undefined) return undefined
  return { seriesIndex, pointIndex }
}

function tabStopSlot(): LineChartSlot | undefined {
  return tabStop.value ? renderedSlot(tabStop.value) : undefined
}

/*
 * Data changes keep the Tab stop by keys (spec "Data changes"). When the plot
 * or the empty state held focus, focus follows after the render, so the
 * screen reader reads the moved cell, or the empty state says why.
 */
let followFocus = false
watch(
  index,
  (next) => {
    const active = activeElement()
    followFocus =
      active !== null &&
      ((gridRef.value?.contains(active) ?? false) ||
        (emptyRef.value?.contains(active) ?? false))
    tabStop.value = repairTabStop(tabStop.value, next)
    pointerSlot.value = undefined
  },
  { flush: 'pre' },
)

watch(
  index,
  (next) => {
    renderedIndex = next
    if (!followFocus) return
    followFocus = false
    if (next.series.length === 0 || next.points.length === 0) {
      plotFocused.value = false
      focusElement(emptyRef.value)
      announce(text.value.empty)
      return
    }
    const slot = tabStopSlot()
    if (slot && activeElement() !== cellElements.get(tabStopKey.value ?? '')) {
      focusSlot(slot)
    }
  },
  { flush: 'post' },
)

// ---- Announcements ---------------------------------------------------------------------

const statusMessage = shallowRef('')

function announce(message: string): void {
  if (message.length === 0) return
  if (statusMessage.value === message) {
    // Live regions ignore identical text; clear it first.
    statusMessage.value = ''
    void nextTick(() => {
      statusMessage.value = message
    })
  } else {
    statusMessage.value = message
  }
}

// ---- Activation ------------------------------------------------------------------------

/** Enter, an exact click, or a qualifying press on a slot that already has focus. */
function activateOrAnnounce(
  slot: LineChartSlot,
  origin: 'plot' | 'table',
): void {
  const observation = observationAt(
    renderedIndex,
    slot.seriesIndex,
    slot.pointIndex,
  )
  const measured = asMeasured(observation)
  if (!measured) {
    announce(text.value.noDataToOpen(observation))
    return
  }
  if (!isActivatable(measured)) {
    announce(text.value.notOpenable(observation))
    return
  }
  const activation: LineChartActivation<TSeries, TPoint> = {
    seriesKey: measured.seriesKey,
    pointKey: measured.pointKey,
    series: measured.series,
    point: measured.point,
    value: measured.value,
    origin,
  }
  emit('activate', activation)
}

function onTableButtonClick(seriesKey: string, pointKey: string): void {
  const slot = renderedSlot({ seriesKey, pointKey })
  if (!slot) return
  // Safari does not focus a clicked button; the handler expects focus here.
  focusElement(tableButtons.get(slotKey(seriesKey, pointKey)))
  activateOrAnnounce(slot, 'table')
}

// ---- Keyboard --------------------------------------------------------------------------

function handleKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.metaKey || event.isComposing) return
  const current = tabStopSlot()
  if (!current) return
  if (event.key === 'Enter') {
    if (event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    activateOrAnnounce(current, 'plot')
    return
  }
  const isArrow = event.key.startsWith('Arrow')
  if (isArrow && (event.ctrlKey || event.shiftKey)) return
  const move = moveForKey(event.key, event.ctrlKey, dir.value)
  if (!move) return
  // Handled keys are consumed at edges too, so the page does not scroll.
  event.preventDefault()
  const next = applyMove(
    current,
    move,
    renderedIndex.series.length,
    renderedIndex.points.length,
  )
  focusSlot(next)
}

/* Older engines throw on the selector; treat that as not focus-visible. */
function matchesFocusVisible(element: HTMLElement): boolean {
  try {
    return element.matches(':focus-visible')
  } catch {
    return false
  }
}

function handleFocusin(event: FocusEvent): void {
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const slot = cellSlots.get(target)
  if (!slot) return
  plotFocused.value = true
  // Assistive technology can move focus to any cell; it becomes the Tab stop.
  const rendered = renderedSlot({ seriesKey: slot.s, pointKey: slot.p })
  if (rendered) tabStop.value = stopAt(renderedIndex, rendered)
  focusVisibleKey.value = matchesFocusVisible(target)
    ? slotKey(slot.s, slot.p)
    : undefined
}

function handleFocusout(event: FocusEvent): void {
  const next = event.relatedTarget
  if (next instanceof Node && gridRef.value?.contains(next)) return
  plotFocused.value = false
  focusVisibleKey.value = undefined
}

// ---- Pointer ---------------------------------------------------------------------------

/** Pointer-inspected slot; set on hover or a touch drag. */
const pointerSlot = shallowRef<LineChartSlot | undefined>()
const pressActivates = shallowRef(false)
const readoutDismissed = shallowRef(false)

interface PressState {
  readonly pointerId: number
  readonly pointerType: string
  readonly startX: number
  readonly startY: number
  readonly focused: LineChartSlot | undefined
  dragged: boolean
}

let press: PressState | undefined
/* The click that follows a pointerup the grid handled (spec "programmatic clicks"). */
let clickMarker:
  { pointerId: number; clientX: number; clientY: number } | undefined
let pendingMove: { x: number; y: number; pointerType: string } | undefined
let moveFrame = 0

function toFrame(clientX: number, clientY: number): { x: number; y: number } {
  const plot = plotRef.value
  const { width, height } = frame.value.layout
  if (!plot) return { x: 0, y: 0 }
  const rect = plot.getBoundingClientRect()
  const scaleX = rect.width > 0 ? width / rect.width : 1
  const scaleY = rect.height > 0 ? height / rect.height : 1
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY,
  }
}

function focusedSlotNow(): LineChartSlot | undefined {
  const active = activeElement()
  if (!(active instanceof HTMLElement)) return undefined
  const slot = cellSlots.get(active)
  return slot
    ? renderedSlot({ seriesKey: slot.s, pointKey: slot.p })
    : undefined
}

function wouldActivate(x: number, y: number): boolean {
  const { layout } = frame.value
  const resolved = resolvePress(layout, markers.value, x, y, focusedSlotNow())
  if (!insideMarkerBox(markers.value, resolved, x, y)) return false
  const measured = asMeasured(
    observationAt(renderedIndex, resolved.seriesIndex, resolved.pointIndex),
  )
  return measured !== undefined && isActivatable(measured)
}

function flushMove(): void {
  moveFrame = 0
  const move = pendingMove
  pendingMove = undefined
  if (!move || isEmpty.value) return
  pointerSlot.value = inspectAt(
    frame.value.layout,
    markers.value,
    move.x,
    move.y,
  )
  pressActivates.value =
    move.pointerType !== 'touch' && wouldActivate(move.x, move.y)
}

function scheduleMove(event: PointerEvent): void {
  pendingMove = {
    ...toFrame(event.clientX, event.clientY),
    pointerType: event.pointerType,
  }
  if (moveFrame === 0) moveFrame = requestAnimationFrame(flushMove)
}

function handlePointerdown(event: PointerEvent): void {
  clickMarker = undefined
  if (!event.isPrimary || event.button !== 0) {
    press = undefined
    return
  }
  press = {
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    startX: event.clientX,
    startY: event.clientY,
    focused: focusedSlotNow(),
    dragged: false,
  }
}

function handleMousedown(event: MouseEvent): void {
  // Focus moves only to the resolved observation, never by hit-testing the
  // overlapping cells (spec "Press resolution").
  event.preventDefault()
}

function handlePointermove(event: PointerEvent): void {
  if (press?.pointerId === event.pointerId && !press.dragged) {
    if (
      Math.hypot(event.clientX - press.startX, event.clientY - press.startY) >
      PRESS_SLOP
    ) {
      press.dragged = true
    }
  }
  // Touch inspects only while dragging; mouse and pen inspect on hover.
  if (event.pointerType === 'touch' && !(press?.dragged ?? false)) return
  scheduleMove(event)
}

function handlePointerup(event: PointerEvent): void {
  const current = press
  press = undefined
  if (current?.pointerId !== event.pointerId) return
  clickMarker = {
    pointerId: event.pointerId,
    clientX: event.clientX,
    clientY: event.clientY,
  }
  if (current.dragged || isEmpty.value) return
  handlePress(current, toFrame(event.clientX, event.clientY))
}

function handlePress(
  current: PressState,
  point: { x: number; y: number },
): void {
  const { layout } = frame.value
  const resolved = resolvePress(
    layout,
    markers.value,
    point.x,
    point.y,
    current.focused,
  )
  const slot = {
    seriesIndex: resolved.seriesIndex,
    pointIndex: resolved.pointIndex,
  }
  focusSlot(slot)
  if (current.pointerType === 'touch') {
    // A first tap only focuses; a tap on the already focused observation acts.
    if (resolved.rule !== 3) activateOrAnnounce(slot, 'plot')
    return
  }
  const measured = asMeasured(
    observationAt(renderedIndex, slot.seriesIndex, slot.pointIndex),
  )
  if (measured && insideMarkerBox(markers.value, slot, point.x, point.y)) {
    if (isActivatable(measured) || resolved.rule !== 3) {
      activateOrAnnounce(slot, 'plot')
    }
    return
  }
  if (!measured && resolved.rule === 2) activateOrAnnounce(slot, 'plot')
}

function handlePointercancel(): void {
  press = undefined
  clickMarker = undefined
}

function inGridOrBand(target: EventTarget | null): boolean {
  if (!(target instanceof Node)) return false
  return (
    (gridRef.value?.contains(target) ?? false) ||
    (bandRef.value?.contains(target) ?? false)
  )
}

function endInspection(): void {
  if (moveFrame !== 0) cancelAnimationFrame(moveFrame)
  moveFrame = 0
  pendingMove = undefined
  pointerSlot.value = undefined
  pressActivates.value = false
}

function onGridPointerleave(event: PointerEvent): void {
  // Moving onto the readout band keeps the inspection: the band freezes it.
  if (event.pointerType !== 'touch' && inGridOrBand(event.relatedTarget)) {
    if (moveFrame !== 0) cancelAnimationFrame(moveFrame)
    moveFrame = 0
    pendingMove = undefined
    return
  }
  endInspection()
}

function onBandPointerleave(event: PointerEvent): void {
  if (inGridOrBand(event.relatedTarget)) return
  endInspection()
}

function handleClick(event: MouseEvent): void {
  const marker = clickMarker
  clickMarker = undefined
  if (marker) {
    const pointerId = (event as Partial<PointerEvent>).pointerId
    const matches =
      typeof pointerId === 'number'
        ? pointerId === marker.pointerId
        : Math.abs(event.clientX - marker.clientX) <= 1 &&
          Math.abs(event.clientY - marker.clientY) <= 1
    // The press rules already handled this click.
    if (matches) return
  }
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const slot = cellSlots.get(target)
  if (!slot) return
  const rendered = renderedSlot({ seriesKey: slot.s, pointKey: slot.p })
  if (!rendered) return
  // Screen-reader, voice-control and programmatic clicks act on their cell exactly.
  focusSlot(rendered)
  activateOrAnnounce(rendered, 'plot')
}

// ---- Readout ---------------------------------------------------------------------------

const inspected = computed<LineChartSlot | undefined>(() => {
  if (isEmpty.value) return undefined
  if (pointerSlot.value) return pointerSlot.value
  if (!plotFocused.value || !tabStop.value) return undefined
  return {
    seriesIndex: tabStop.value.seriesIndex,
    pointIndex: tabStop.value.pointIndex,
  }
})

const inspectedKey = computed(() => {
  const slot = inspected.value
  if (!slot) return undefined
  const series = index.value.series[slot.seriesIndex]
  const point = index.value.points[slot.pointIndex]
  return series && point ? slotKey(series.key, point.key) : undefined
})

watch(inspectedKey, () => {
  readoutDismissed.value = false
})

const readoutVisible = computed(
  () => inspectedKey.value !== undefined && !readoutDismissed.value,
)

// One Escape hides the readout from any focus position; the next goes to an
// enclosing overlay. The layer exists only while the readout is rendered.
useEscapeDismissableLayer(readoutRef, () => {
  readoutDismissed.value = true
})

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
    style: {
      '--ghost-line-chart-readout-x': `${String(px(fraction * 100))}%`,
    },
  }
})

// ---- Values table ----------------------------------------------------------------------

const tableOpen = useControllableState<boolean>({
  prop: () => props.valuesTableOpen,
  defaultValue: false,
  onChange: (open) => {
    emit('update:valuesTableOpen', open)
  },
})

const tableShown = computed(
  () => props.valuesTable === 'visible' || tableOpen.value,
)

function toggleTable(): void {
  tableOpen.value = !tableOpen.value
}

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
          seriesKey: row.key,
          cell,
          context: text.value.tableButtonContext(cell.observation),
        },
      ]
    }),
  })),
)

// ---- Measurement -----------------------------------------------------------------------

let resizeObserver: ResizeObserver | undefined
let measureFrame = 0

function measure(): void {
  measureFrame = 0
  const plot = plotRef.value
  const root = rootRef.value
  if (!root) return
  const style = getComputedStyle(root)
  if (props.dir === undefined) {
    measuredDir.value = style.direction === 'rtl' ? 'rtl' : 'ltr'
  }
  if (!plot) return
  const width = plot.clientWidth
  const height = plot.clientHeight
  // A chart that is not laid out (display: none, or a test DOM) keeps its layout.
  if (width <= 0 || height <= 0) return
  const nextGeometry = readGeometry((property) =>
    style.getPropertyValue(property),
  )
  if (!sameGeometry(nextGeometry, geometry.value)) geometry.value = nextGeometry
  if (width !== size.value.width || height !== size.value.height) {
    size.value = { width, height }
  }
}

function sameGeometry(a: LineChartGeometry, b: LineChartGeometry): boolean {
  return (
    a.yAxisWidth === b.yAxisWidth &&
    a.xAxisHeight === b.xAxisHeight &&
    a.directLabelWidth === b.directLabelWidth &&
    a.tickSpacing === b.tickSpacing &&
    a.readoutBandHeight === b.readoutBandHeight
  )
}

function scheduleMeasure(): void {
  if (measureFrame !== 0) return
  measureFrame = requestAnimationFrame(measure)
}

function observePlot(): void {
  resizeObserver?.disconnect()
  if (!plotRef.value) return
  if (typeof ResizeObserver === 'undefined') {
    scheduleMeasure()
    return
  }
  resizeObserver ??= new ResizeObserver(scheduleMeasure)
  resizeObserver.observe(plotRef.value)
}

onMounted(() => {
  renderedIndex = index.value
  observePlot()
  // The plot is re-created after the empty state; observe the new element.
  watch(plotRef, observePlot, { flush: 'post' })
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = undefined
  if (measureFrame !== 0) cancelAnimationFrame(measureFrame)
  if (moveFrame !== 0) cancelAnimationFrame(moveFrame)
  measureFrame = 0
  moveFrame = 0
})

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => index.value.issues,
    (issues) => {
      for (const issue of issues) {
        switch (issue.kind) {
          case 'duplicate-series':
          case 'duplicate-point':
            logGhostCode('GHOST112', {
              kind: issue.kind === 'duplicate-series' ? 'series' : 'point',
              key: issue.key,
            })
            break
          case 'duplicate-value':
            logGhostCode('GHOST113', {
              series: issue.seriesKey,
              point: issue.pointKey,
            })
            break
          case 'unknown-point':
            logGhostCode('GHOST114', {
              series: issue.seriesKey,
              point: issue.pointKey,
              problem: 'names no point in points',
            })
            break
          case 'non-finite':
            logGhostCode('GHOST114', {
              series: issue.seriesKey,
              point: issue.pointKey,
              problem: `is not a finite number (${String(issue.value)})`,
            })
            break
        }
      }
    },
    { immediate: true },
  )
  watch(
    () => props.yDomain,
    (domain) => {
      if (domain === undefined || isValidDomain(domain)) return
      logGhostCode('GHOST116', {
        low: String(domain[0]),
        high: String(domain[1]),
      })
    },
    { immediate: true },
  )
  watch(
    () => [index.value, frame.value.scale] as const,
    ([idx, scale]) => {
      if (!scale.fixed) return
      const [low, high] = scale.domain
      for (const [seriesIndex, row] of idx.values.entries()) {
        for (const [pointIndex, value] of row.entries()) {
          if (value === undefined || (value >= low && value <= high)) continue
          logGhostCode('GHOST115', {
            series: idx.series[seriesIndex]?.key ?? '',
            point: idx.points[pointIndex]?.key ?? '',
            value: String(value),
            low: String(low),
            high: String(high),
          })
          return
        }
      }
    },
    { immediate: true },
  )
}

// ---- Exposed ---------------------------------------------------------------------------

function focusPoint(
  ref: LineChartPointRef,
  options?: LineChartFocusOptions,
): boolean {
  const slot = renderedSlot(ref)
  if (!slot) return false
  const key = slotKey(ref.seriesKey, ref.pointKey)
  if (!cellElements.has(key)) return false
  if (options?.origin === 'table') {
    const button = tableButtons.get(key)
    if (button) {
      tabStop.value = stopAt(renderedIndex, slot)
      return focusElement(button)
    }
  }
  return focusSlot(slot)
}

function focusPlot(): boolean {
  const slot = tabStopSlot()
  return slot ? focusSlot(slot) : false
}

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
      <ul data-part="legend" :aria-label="text.legendLabel">
        <li
          v-for="row in rows"
          :key="row.key"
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
        </li>
      </ul>
      <GhostVisuallyHidden :id="summaryId" as="div" data-part="summary">
        {{ summaryText }}
      </GhostVisuallyHidden>
      <div ref="plot" data-part="plot" style="position: relative">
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
          <g
            v-for="entry in drawing.series"
            :key="entry.key"
            data-part="series"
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
            :data-series-index="directLabel.seriesIndex"
            :data-marker="directLabel.marker"
            :data-dash="directLabel.dash"
            :x="directLabel.x"
            :y="directLabel.y"
            :text-anchor="directLabel.anchor"
            dominant-baseline="middle"
            fill="currentColor"
          >
            {{ directLabel.text }}
          </text>
        </svg>
        <div
          ref="band"
          data-part="readout-band"
          :style="bandStyle"
          @pointerleave="onBandPointerleave"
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
                v-for="(row, seriesIndex) in readout.rows"
                :key="row.series.key"
                data-part="readout-row"
                :data-series-index="seriesIndex"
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
          @pointerdown="handlePointerdown"
          @pointermove="handlePointermove"
          @pointerup="handlePointerup"
          @pointercancel="handlePointercancel"
          @pointerleave="onGridPointerleave"
          @mousedown="handleMousedown"
          @click="handleClick"
          @keydown="handleKeydown"
          @focusin="handleFocusin"
          @focusout="handleFocusout"
        >
          <div
            v-for="row in rows"
            :key="row.key"
            role="row"
            data-part="row"
            :aria-rowindex="row.seriesIndex + 1"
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
        v-if="valuesTable === 'toggle'"
        type="button"
        data-part="table-toggle"
        :aria-expanded="tableOpen ? 'true' : 'false'"
        :aria-controls="tableId"
        :data-open="tableOpen ? '' : undefined"
        @click="toggleTable"
      >
        {{ tableOpen ? text.hideTable : text.showTable }}
      </button>
      <table v-if="tableShown" :id="tableId" data-part="table">
        <caption>
          {{
            text.tableCaption(label)
          }}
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
                :ref="tableButtonRef(entry.seriesKey, tableRow.key)"
                type="button"
                tabindex="-1"
                data-part="table-button"
                :aria-current="
                  openedKey === entry.cell.key ? 'true' : undefined
                "
                :data-opened="openedKey === entry.cell.key ? '' : undefined"
                @click="onTableButtonClick(entry.seriesKey, tableRow.key)"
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
      <slot name="empty">{{ text.empty }}</slot>
    </div>
    <GhostVisuallyHidden data-part="status" role="status">
      {{ statusMessage }}
    </GhostVisuallyHidden>
  </div>
</template>
