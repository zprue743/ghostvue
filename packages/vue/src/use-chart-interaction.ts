import {
  asMeasured,
  findChartInputIssues,
  isValidDomain,
  observationAt,
  slotKey,
  type ChartIndex,
  type ChartSlot,
  keepReferenceBands,
  keepReferenceLines,
} from '@ghostvue/core/chart-parts'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUpdated,
  shallowRef,
  watch,
  type ComputedRef,
  type Ref,
  type ShallowRef,
} from 'vue'

import {
  LABEL_SIZE,
  PRESS_SLOP,
  applyMove,
  moveForKey,
  repairTabStop,
  refKey,
  slotStop,
  type ChartMove,
  type ChartTabStop,
} from './chart-model'
import { logGhostCode, type GhostCode } from './dev-codes'
import { useConfigLocale } from './ghost-config-provider'
import type {
  GhostLineChartProps,
  LineChartActivation,
  LineChartDirection,
  LineChartFocusOptions,
  LineChartMeasuredObservation,
  LineChartObservation,
  LineChartPoint,
  LineChartPointKey,
  LineChartPointRef,
  LineChartReferenceBand,
  LineChartReferenceLine,
  LineChartSeries,
  LineChartSize,
} from './ghost-line-chart'
import { useTextDirection } from './text-direction'
import { useControllableState } from './use-controllable-state'
import { useEscapeDismissableLayer } from './use-dismissable-layer'

/*
 * Interaction shared by the charts that have a grid: measurement, the roving
 * Tab stop, keys, pointer and touch presses, the readout's lifetime,
 * announcements and focus return. Each chart keeps its own layout, drawing
 * and hit testing, and passes the last in as `inspectAt` and `resolvePress`.
 *
 * Internal to the package. The line chart's behavior is specified in
 * docs/components/line-chart-spec.md and the differences of the others in their
 * own specs, such as docs/components/bar-chart-spec.md.
 */

type ElementRef = Readonly<ShallowRef<HTMLElement | null>>

// ---- Measurement -----------------------------------------------------------------------

export interface UseChartMeasurementOptions<Geometry extends object> {
  readonly elements: { readonly root: ElementRef; readonly plot: ElementRef }
  /** The `dir` prop. Without it the root's computed direction is read. */
  readonly dir: () => LineChartDirection | undefined
  readonly initialSize: LineChartSize
  readonly defaultGeometry: Geometry
  /**
   * The value axes beside the plot: the variable for the room of the labels, and
   * the selector of the axis.
   */
  readonly labelAxes: readonly (readonly [property: string, axis: string])[]
  /** Text of those labels. Other text can need other room. */
  readonly labels: () => string
  /** Width that axis titles and direct labels take, which the axes can't have. */
  readonly taken: () => number
  /**
   * For a chart whose scale depends on the room, because texts at its marks may
   * not fit: all else that the scale depends on. As long as that is the same, the
   * room only grows. Otherwise two scales that need each other's room would
   * alternate forever. Empty without such texts.
   */
  readonly scaleInputs?: () => readonly unknown[]
  /**
   * The labels below the plot, when the layout keeps those at both ends inside.
   * They are centered on their points.
   */
  readonly pointLabels?: {
    /** `data-part` of the axis. */
    readonly axis: string
    /** The drawn ones, in order. A new list for every layout. */
    readonly ticks: () => readonly { readonly key: string }[]
    /** Changes with the data, and with it the texts. */
    readonly data: () => unknown
  }
  readonly readGeometry: (
    read: (property: string) => string,
    textScale: number,
    rem: number,
  ) => Geometry
}

/** Room for an axis title at text scale 1. */
export const TITLE_SIZE = 16
/* Between a value label and the plot. */
const LABEL_GAP = 6
/* The default room for the labels of a value axis beside the plot. */
const LABEL_ROOM = 40

/** Plot size, geometry variables and direction, measured after mount. */
export function useChartMeasurement<Geometry extends object>(
  options: UseChartMeasurementOptions<Geometry>,
): {
  size: ShallowRef<LineChartSize>
  geometry: ShallowRef<Geometry>
  dir: ComputedRef<LineChartDirection>
  /**
   * Widths of the `pointLabels` drawn so far, by point. Empty on the server and in
   * the first render.
   */
  tickWidths: ShallowRef<ReadonlyMap<string, number>>
  /** Measures at once, for a style change that no resize reports. */
  measure: () => void
} {
  const { elements, pointLabels, scaleInputs = () => [] } = options
  const size = shallowRef<LineChartSize>({ ...options.initialSize })
  const geometry: ShallowRef<Geometry> = shallowRef(options.defaultGeometry)
  // Follows a `dir` change on an ancestor; `measure` picks up any other change.
  const { dir, read: readDir } = useTextDirection(elements.root, options.dir)

  let resizeObserver: ResizeObserver | undefined
  let measureFrame = 0
  // The room so far for the same `scaleInputs`, plot size and text size.
  let room = 0
  let roomFor = ''

  const tickWidths = shallowRef<ReadonlyMap<string, number>>(new Map())
  let widthsFor: readonly unknown[] = []

  function measurePointLabels(): void {
    if (!pointLabels) return
    const labels =
      elements.plot.value?.querySelectorAll<SVGTextElement>(
        `[data-part="${pointLabels.axis}"] > [data-part="tick"]`,
      ) ?? []
    // Room for one label can hide it for another. Its width stays known, or the
    // two layouts would alternate.
    const basis = [pointLabels.data(), geometry.value]
    const widths = new Map(
      basis.every((value, i) => value === widthsFor[i]) ? tickWidths.value : [],
    )
    widthsFor = basis
    pointLabels.ticks().forEach(({ key }, i) => {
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

  function measure(): void {
    measureFrame = 0
    const plot = elements.plot.value
    const root = elements.root.value
    if (!root || !plot) return
    readDir()
    const width = plot.clientWidth
    const height = plot.clientHeight
    // A chart that is not laid out (display: none, or a test DOM) keeps its layout.
    if (width <= 0 || height <= 0) return
    const style = getComputedStyle(root)
    const tick = plot.querySelector('[data-part="tick"]')
    const textScale = Math.max(1, (tick ? fontSize(tick) : 0) / LABEL_SIZE)
    const nextFor = String([width, height, textScale])
    if (nextFor !== roomFor) room = 0
    roomFor = nextFor
    // Long labels get the room they need, up to a share that leaves a plot.
    const most =
      (width - options.taken()) * (options.labelAxes.length > 1 ? 0.4 : 0.5)
    const labelRoom = (property: string): string => {
      const axis = options.labelAxes.find(([name]) => name === property)
      if (!axis) return ''
      const widths = Array.from(
        plot.querySelectorAll<SVGTextElement>(
          `${axis[1]} > [data-part="tick"]`,
        ),
        (label) =>
          // Not in a test DOM.
          'getComputedTextLength' in label
            ? Math.ceil(label.getComputedTextLength()) + LABEL_GAP
            : 0,
      )
      const needed = Math.min(Math.max(room, ...widths), most)
      if (scaleInputs().length > 0) room = needed
      return needed > LABEL_ROOM * textScale ? String(needed) : ''
    }
    const nextGeometry = options.readGeometry(
      (property) => style.getPropertyValue(property) || labelRoom(property),
      textScale,
      fontSize(root.ownerDocument.documentElement),
    )
    if (!sameLengths(nextGeometry, geometry.value))
      geometry.value = nextGeometry
    const nextSize = { width, height }
    if (!sameLengths(nextSize, size.value)) size.value = nextSize
    measurePointLabels()
  }

  function scheduleMeasure(): void {
    if (measureFrame !== 0) return
    measureFrame = requestAnimationFrame(measure)
  }

  /*
   * A page is laid out for the sheet after `beforeprint`, and no resize reports
   * it. A drawing from a narrow screen would stretch over the sheet, so until
   * `afterprint` the plot is at most as large as its layout. That keeps the grid
   * in its place too. A chart that only paper shows gets its initial size.
   */
  function capPlot({ type }: Event): void {
    for (const side of ['width', 'height'] as const)
      elements.plot.value?.style.setProperty(
        `max-${side}`,
        type === 'beforeprint' ? `${String(size.value[side])}px` : '',
      )
  }

  function observePlot(): void {
    resizeObserver?.disconnect()
    if (!elements.plot.value) return
    if (typeof ResizeObserver === 'undefined') {
      scheduleMeasure()
      return
    }
    resizeObserver ??= new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(elements.plot.value)
  }

  onMounted(() => {
    measurePointLabels()
    if (pointLabels)
      watch(pointLabels.ticks, measurePointLabels, { flush: 'post' })
    observePlot()
    // The plot is re-created after the empty state; observe the new element.
    watch(elements.plot, observePlot, { flush: 'post' })
    // After the whole update: another watcher can change the labels once more, and
    // the page has to show the text that is measured.
    const measureNext = () => void nextTick(measure)
    watch(() => options.labels() + String(options.taken()), measureNext)
    // Apart from the labels, which also change with the room.
    watch(scaleInputs, () => {
      room = 0
      measureNext()
    })
    window.addEventListener('beforeprint', capPlot)
    window.addEventListener('afterprint', capPlot)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('beforeprint', capPlot)
    window.removeEventListener('afterprint', capPlot)
    resizeObserver?.disconnect()
    cancelAnimationFrame(measureFrame)
  })

  return { size, geometry, dir, tickWidths, measure }
}

/** Every tick text, for {@link UseChartMeasurementOptions.labels}. */
export function axisTexts(
  axes: readonly { readonly ticks: readonly { readonly text: string }[] }[],
): string {
  return axes.flatMap(({ ticks }) => ticks.map(({ text }) => text)).join()
}

/* 0 where nothing computes a size, such as a test DOM. */
function fontSize(element: Element): number {
  return parseFloat(getComputedStyle(element).fontSize) || 0
}

/* Both hold only numbers, in the order of the same defaults. */
function sameLengths(a: object, b: object): boolean {
  return String(Object.values(a)) === String(Object.values(b))
}

// ---- Interaction -----------------------------------------------------------------------

/** What a press at a position means, after the chart's own hit testing. */
export interface ChartPressTarget extends ChartSlot {
  /** The press is inside the target's box, so a mouse press can activate it. */
  readonly inside: boolean
  /** The press landed on the observation that already had focus. */
  readonly onFocused: boolean
}

export interface UseChartInteractionOptions<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
> {
  readonly index: ComputedRef<ChartIndex<TSeries, TPoint>>
  readonly dir: Readonly<Ref<LineChartDirection>>
  readonly elements: {
    readonly plot: ElementRef
    readonly grid: ElementRef
    readonly readout: ElementRef
    /** What replaces the grid without data, or with every series hidden. */
    readonly empty: ElementRef
    /** Omit without a values table. */
    readonly tableToggle?: ElementRef
  }
  /**
   * Size of the layout that `inspectAt` and `resolvePress` coordinates use.
   * Omit when they are pixels of the plot.
   */
  readonly layoutSize?: () => LineChartSize
  /** `undefined` when nothing is near enough to inspect. */
  readonly inspectAt: (x: number, y: number) => ChartSlot | undefined
  readonly resolvePress: (
    x: number,
    y: number,
    focused: ChartSlot | undefined,
    touch: boolean,
  ) => ChartPressTarget | undefined
  readonly isActivatable: (
    observation: LineChartMeasuredObservation<TSeries, TPoint>,
  ) => boolean
  readonly messages: () => {
    readonly empty: string
    readonly noDataToOpen: (
      observation: LineChartObservation<TSeries, TPoint>,
    ) => string
    readonly notOpenable: (
      observation: LineChartObservation<TSeries, TPoint>,
    ) => string
  }
  readonly onActivate: (
    activation: LineChartActivation<TSeries, TPoint>,
  ) => void
  /** Whether a pointer leaving the grid for this element keeps its inspection. */
  readonly keepsInspection: (target: Node) => boolean
  /**
   * Whether grid rows are points and columns are series. A change replaces
   * every cell. Omit when rows are always series.
   */
  readonly pointRows?: () => boolean
  /** The slot a key leads to. Omit when rows are series with the same points. */
  readonly move?: (
    index: ChartIndex<TSeries, TPoint>,
    slot: ChartSlot,
    move: ChartMove,
  ) => ChartSlot
  /** Finds the Tab stop's place in new data. Omit when series share points. */
  readonly repair?: (
    stop: ChartTabStop | undefined,
    index: ChartIndex<TSeries, TPoint>,
    /** The data that the stop's positions are from. */
    previous: ChartIndex<TSeries, TPoint>,
  ) => ChartTabStop | undefined
  /** The point inspected in another chart. Omit when charts are not linked. */
  readonly linkedPoint?: () => LineChartPointKey | undefined
  /** The user inspected another observation in this chart, or stopped. */
  readonly onInspect?: (ref: LineChartPointRef | undefined) => void
}

/** Rows are series and columns points, the same ones for every series. */
function moveInTable(
  { series, points }: ChartIndex,
  slot: ChartSlot,
  move: ChartMove,
): ChartSlot {
  return applyMove(slot, move, series.length, points.length)
}

function activeElement(): Element | null {
  return typeof document === 'undefined' ? null : document.activeElement
}

function focusElement(element: HTMLElement | undefined | null): boolean {
  if (!element) return false
  element.focus({ preventScroll: true })
  return true
}

/* Older engines throw on the selector; treat that as not focus-visible. */
export function matchesFocusVisible(element: HTMLElement): boolean {
  try {
    return element.matches(':focus-visible')
  } catch {
    return false
  }
}

// The returned members are inferred: they are read by the charts only.
export function useChartInteraction<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(options: UseChartInteractionOptions<TSeries, TPoint>) {
  const { index, elements } = options
  const repair = options.repair ?? repairTabStop

  // ---- Tab stop and focus ----------------------------------------------------------------

  /*
   * The index the DOM currently shows. `focusPoint` resolves against it, so a
   * call in the same tick as a prop change sees what is rendered, as the spec
   * requires; it is replaced after each render.
   */
  let renderedIndex: ChartIndex<TSeries, TPoint> = index.value
  const isEmpty = () =>
    index.value.series.length === 0 || index.value.points.length === 0

  const tabStop = shallowRef<ChartTabStop | undefined>(
    repair(undefined, index.value, index.value),
  )
  const plotFocused = shallowRef(false)
  const focusVisibleKey = shallowRef<string | undefined>()

  const tabStopKey = computed(() => refKey(tabStop.value))

  /* Elements by slot key, and the reverse, kept by per-key ref callbacks. */
  const cellElements = new Map<string, HTMLElement>()
  const cellSlots = new WeakMap<HTMLElement, LineChartPointRef>()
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
          cellSlots.set(element, { seriesKey, pointKey })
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

  function stopAt(
    idx: ChartIndex<TSeries, TPoint>,
    slot: ChartSlot,
  ): ChartTabStop {
    return slotStop(idx, slot.seriesIndex, slot.pointIndex)
  }

  /** Focuses a rendered slot and makes it the Tab stop. */
  function focusSlot(slot: ChartSlot): boolean {
    const stop = stopAt(renderedIndex, slot)
    const element = cellElements.get(refKey(stop))
    if (!element) return false
    tabStop.value = stop
    return focusElement(element)
  }

  function renderedSlot(ref: LineChartPointRef): ChartSlot | undefined {
    const seriesIndex = renderedIndex.seriesPosition.get(ref.seriesKey)
    const pointIndex = renderedIndex.pointPosition.get(ref.pointKey)
    if (seriesIndex === undefined || pointIndex === undefined) return undefined
    return { seriesIndex, pointIndex }
  }

  function tabStopSlot(): ChartSlot | undefined {
    return tabStop.value ? renderedSlot(tabStop.value) : undefined
  }

  /** Keys of the focused cell or table button. */
  function focusedKeys(): LineChartPointRef | undefined {
    const active = activeElement()
    return active instanceof HTMLElement ? cellSlots.get(active) : undefined
  }

  /*
   * Data changes keep the Tab stop by keys (spec "Data changes"). A structure
   * change replaces every cell and keeps it the same way.
   */
  watch(
    [index, () => options.pointRows?.()],
    ([next], [previous]) => {
      tabStop.value = repair(tabStop.value, next, previous)
      // A resting pointer sends no event, so look again at where it is.
      pointerSlot.value =
        pointerSlot.value && lastMove && !isEmpty()
          ? options.inspectAt(lastMove.x, lastMove.y)
          : undefined
    },
    { flush: 'pre' },
  )

  /*
   * A cell or table button loses focus when a render moves or removes it. Focus
   * then goes to the element in its place, so the screen reader reads it: a
   * button that is gone (`activatable` and the table's open state can do that
   * too, so this follows renders) falls back to its value's cell. The table's
   * toggle, which goes away when `valuesTable` changes, falls back to the Tab
   * stop. Without data the empty state says why.
   */
  let focusBefore:
    { stop?: ChartTabStop | undefined; button: boolean } | undefined
  onBeforeUpdate(() => {
    const active = activeElement()
    const keys = focusedKeys()
    const slot = keys && renderedSlot(keys)
    // Removing the focused cell sends `focusout`, which can render once more
    // before the updated hook. Focus is gone by then, so keep the first answer.
    if (slot) {
      focusBefore = {
        stop: stopAt(renderedIndex, slot),
        button: !elements.grid.value?.contains(active),
      }
    } else if (elements.empty.value?.contains(active)) {
      focusBefore = { button: false }
    } else if (active && active === elements.tableToggle?.value) {
      focusBefore = { stop: tabStop.value, button: false }
    }
  })
  onUpdated(() => {
    const before = focusBefore
    const previous = renderedIndex
    focusBefore = undefined
    renderedIndex = index.value
    updatePressActivates()
    if (!before || activeElement() !== document.body) return
    const stop = repair(before.stop, renderedIndex, previous)
    if (!stop) {
      plotFocused.value = false
      focusElement(elements.empty.value)
      announce(options.messages().empty)
      return
    }
    const button = before.button && tableButtons.get(refKey(stop))
    if (button) focusElement(button)
    else focusSlot(stop)
  })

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
  function activateOrAnnounce(slot: ChartSlot, origin: 'plot' | 'table'): void {
    const observation = observationAt(
      renderedIndex,
      slot.seriesIndex,
      slot.pointIndex,
    )
    const measured = asMeasured(observation)
    if (!measured) {
      announce(options.messages().noDataToOpen(observation))
      return
    }
    if (!options.isActivatable(measured)) {
      announce(options.messages().notOpenable(observation))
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
    options.onActivate(activation)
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
    const move = moveForKey(event.key, event.ctrlKey, options.dir.value)
    if (!move) return
    // Handled keys are consumed at edges too, so the page does not scroll.
    event.preventDefault()
    focusSlot((options.move ?? moveInTable)(renderedIndex, current, move))
  }

  function handleFocusin(event: FocusEvent): void {
    const target = event.target
    if (!(target instanceof HTMLElement)) return
    const slot = cellSlots.get(target)
    if (!slot) return
    pointerLeft = false
    plotFocused.value = true
    // Assistive technology can move focus to any cell; it becomes the Tab stop.
    const rendered = renderedSlot(slot)
    if (rendered) tabStop.value = stopAt(renderedIndex, rendered)
    focusVisibleKey.value = matchesFocusVisible(target)
      ? refKey(slot)
      : undefined
  }

  function handleFocusout(event: FocusEvent): void {
    const next = event.relatedTarget
    if (next instanceof Node && elements.grid.value?.contains(next)) return
    plotFocused.value = false
    focusVisibleKey.value = undefined
    reportStop()
  }

  // ---- Pointer ---------------------------------------------------------------------------

  /** Pointer-inspected slot; set on hover or a touch drag. */
  const pointerSlot = shallowRef<ChartSlot | undefined>()
  const pressActivates = shallowRef(false)
  const readoutDismissed = shallowRef(false)

  interface PressState {
    readonly pointerId: number
    readonly pointerType: string
    readonly startX: number
    readonly startY: number
    /** Keys of the focused cell; its position can change during the press. */
    readonly focused: LineChartPointRef | undefined
    dragged: boolean
  }

  let press: PressState | undefined
  /* The click that follows a pointerup the grid handled (spec "programmatic clicks"). */
  let clickMarker:
    { pointerId: number; clientX: number; clientY: number } | undefined
  let pendingMove: { x: number; y: number; pointerType: string } | undefined
  /* The pointer left last, so a change of the inspected value is not a choice. */
  let pointerLeft = false
  /* The move that `pointerSlot` was read from. */
  let lastMove: typeof pendingMove
  let moveFrame = 0

  function toFrame(clientX: number, clientY: number): { x: number; y: number } {
    const plot = elements.plot.value
    if (!plot) return { x: 0, y: 0 }
    const rect = plot.getBoundingClientRect()
    const { width, height } = options.layoutSize?.() ?? rect
    const scaleX = rect.width > 0 ? width / rect.width : 1
    const scaleY = rect.height > 0 ? height / rect.height : 1
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    }
  }

  function wouldActivate(x: number, y: number): boolean {
    const focused = focusedKeys()
    const resolved = options.resolvePress(
      x,
      y,
      focused && renderedSlot(focused),
      false,
    )
    if (!resolved?.inside) return false
    const measured = asMeasured(
      observationAt(renderedIndex, resolved.seriesIndex, resolved.pointIndex),
    )
    return measured !== undefined && options.isActivatable(measured)
  }

  function flushMove(): void {
    moveFrame = 0
    const move = pendingMove
    pendingMove = undefined
    if (!move || isEmpty()) return
    lastMove = move
    pointerLeft = false
    pointerSlot.value = options.inspectAt(move.x, move.y)
    // Pointing at the value that already has focus changes no key.
    if (showsLink.value) inspectOwn()
    updatePressActivates()
  }

  function updatePressActivates(): void {
    pressActivates.value = !!(
      pointerSlot.value &&
      lastMove &&
      lastMove.pointerType !== 'touch' &&
      wouldActivate(lastMove.x, lastMove.y)
    )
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
      focused: focusedKeys(),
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
    if (current.dragged || isEmpty()) return
    handlePress(current, toFrame(event.clientX, event.clientY))
  }

  function handlePress(
    current: PressState,
    point: { x: number; y: number },
  ): void {
    const touch = current.pointerType === 'touch'
    const resolved = options.resolvePress(
      point.x,
      point.y,
      current.focused && renderedSlot(current.focused),
      touch,
    )
    if (!resolved) return
    focusSlot(resolved)
    if (touch) {
      // A first tap only focuses; a tap on the already focused observation acts.
      if (resolved.onFocused) activateOrAnnounce(resolved, 'plot')
      return
    }
    const measured = asMeasured(
      observationAt(renderedIndex, resolved.seriesIndex, resolved.pointIndex),
    )
    if (
      measured
        ? resolved.inside &&
          (options.isActivatable(measured) || resolved.onFocused)
        : resolved.onFocused
    ) {
      activateOrAnnounce(resolved, 'plot')
    }
  }

  function handlePointercancel(): void {
    press = undefined
    clickMarker = undefined
  }

  function staysInspecting(target: EventTarget | null): boolean {
    return target instanceof Node && options.keepsInspection(target)
  }

  function dropMove(): void {
    cancelAnimationFrame(moveFrame)
    moveFrame = 0
    pendingMove = undefined
  }

  function endInspection(): void {
    dropMove()
    pointerLeft = true
    pointerSlot.value = undefined
    pressActivates.value = false
    reportStop()
  }

  function onGridPointerleave(event: PointerEvent): void {
    // Moving onto the readout band keeps the inspection and freezes it.
    if (event.pointerType !== 'touch' && staysInspecting(event.relatedTarget))
      dropMove()
    else endInspection()
  }

  /** For the element around the grid whose own leave ends the inspection. */
  function onAreaPointerleave(event: PointerEvent): void {
    if (staysInspecting(event.relatedTarget)) return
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
    const rendered = renderedSlot(slot)
    if (!rendered) return
    // Screen-reader, voice-control and programmatic clicks act on their cell exactly.
    focusSlot(rendered)
    activateOrAnnounce(rendered, 'plot')
  }

  // ---- Readout ---------------------------------------------------------------------------

  /** What the user inspects in this chart. */
  const ownSlot = computed<ChartSlot | undefined>(() => {
    if (isEmpty()) return undefined
    return pointerSlot.value ?? (plotFocused.value ? tabStop.value : undefined)
  })
  const ownRef = computed<LineChartPointRef | undefined>(() => {
    const slot = ownSlot.value
    if (!slot) return undefined
    const series = index.value.series[slot.seriesIndex]
    const point = index.value.points[slot.pointIndex]
    return series && point
      ? { seriesKey: series.key, pointKey: point.key }
      : undefined
  })
  /* Marks the cell. A link changes no cell, so this never follows one. */
  const inspectedKey = computed(() => refKey(ownRef.value))

  /*
   * Linked charts: `linkedPoint` and the user's own inspection both choose the
   * point that is shown, and the latest change wins.
   */
  const showsLink = shallowRef(options.linkedPoint?.() !== undefined)

  /* The point that is shown, with the series a custom readout can mark. */
  const inspected = computed<ChartSlot | undefined>(() => {
    if (!showsLink.value) return ownSlot.value
    const linked = options.linkedPoint?.()
    const pointIndex =
      linked === undefined ? undefined : index.value.pointPosition.get(linked)
    return pointIndex === undefined || isEmpty()
      ? undefined
      : { seriesIndex: tabStop.value?.seriesIndex ?? 0, pointIndex }
  })

  /* Key of the last `inspect`, `undefined` after a stop. A link clears it. */
  let reported: string | undefined
  function report(ref: LineChartPointRef | undefined): void {
    const key = refKey(ref)
    if (key === reported) return
    reported = key
    options.onInspect?.(ref)
  }
  /**
   * Reports a stop during the event that caused it. The chart that focus or the
   * pointer goes to reports later, after a render, so its report is the last.
   */
  function reportStop(): void {
    if (!showsLink.value && !ownSlot.value) report(undefined)
  }

  function inspectOwn(): void {
    showsLink.value = false
    readoutDismissed.value = false
    report(ownRef.value)
  }

  watch(inspectedKey, (key) => {
    // Leaving is not inspecting: a newer link stays, and nothing is reported.
    if (showsLink.value && (key === undefined || pointerLeft)) return
    inspectOwn()
  })

  watch(
    () => options.linkedPoint?.(),
    (linked) => {
      if (linked === undefined) {
        // Hidden everywhere, also where the user still inspects a value.
        showsLink.value = false
        readoutDismissed.value = true
        reported = undefined
        return
      }
      // This chart's own report, handed back by the application.
      if (
        !showsLink.value &&
        !readoutDismissed.value &&
        ownRef.value?.pointKey === linked
      )
        return
      showsLink.value = true
      readoutDismissed.value = false
      reported = undefined
    },
  )

  const readoutVisible = computed(
    () => inspected.value !== undefined && !readoutDismissed.value,
  )

  // One Escape hides the readout from any focus position; the next goes to an
  // enclosing overlay. The layer exists only while the readout is rendered. A
  // link has none: Escape belongs to the chart that the user inspects.
  useEscapeDismissableLayer(
    () => (showsLink.value ? null : elements.readout.value),
    () => {
      readoutDismissed.value = true
      report(undefined)
    },
  )

  // ---- Exposed ---------------------------------------------------------------------------

  function focusPoint(
    ref: LineChartPointRef,
    focusOptions?: LineChartFocusOptions,
  ): boolean {
    const slot = renderedSlot(ref)
    if (!slot) return false
    const key = refKey(ref)
    if (!cellElements.has(key)) return false
    if (focusOptions?.origin === 'table') {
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

  onMounted(() => {
    renderedIndex = index.value
  })

  onBeforeUnmount(dropMove)

  return {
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
    /** Listeners for the grid element, bound with `v-on`. */
    gridListeners: {
      pointerdown: handlePointerdown,
      pointermove: handlePointermove,
      pointerup: handlePointerup,
      pointercancel: handlePointercancel,
      pointerleave: onGridPointerleave,
      mousedown: handleMousedown,
      click: handleClick,
      keydown: handleKeydown,
      focusin: handleFocusin,
      focusout: handleFocusout,
    },
    onAreaPointerleave,
    onTableButtonClick,
    focusPoint,
    focusPlot,
  }
}

// ---- Value text and activation -----------------------------------------------------------

/** Formats values for cells and ticks, and resolves the `activatable` prop. */
export function useChartValues<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(
  props: Pick<
    GhostLineChartProps<TSeries, TPoint>,
    'activatable' | 'formatValue' | 'getValueHref' | 'locale'
  >,
): {
  /** The `locale` prop, or what a config provider sets. */
  locale: ComputedRef<string>
  formatMeasured: (
    observation: LineChartMeasuredObservation<TSeries, TPoint>,
  ) => string
  /** For numbers that are not one observation: ticks and totals. */
  formatNumber: (value: number) => string
  isActivatable: (
    observation: LineChartMeasuredObservation<TSeries, TPoint>,
  ) => boolean
  /** Address of a value in the table. Call it for activatable values only. */
  tableHref: (
    observation: LineChartObservation<TSeries, TPoint>,
  ) => string | undefined
} {
  const locale = useConfigLocale(props)
  const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
  return {
    locale,
    formatMeasured: (observation) =>
      props.formatValue
        ? props.formatValue(observation.value, observation)
        : numberFormat.value.format(observation.value),
    formatNumber: (value) =>
      props.formatValue
        ? props.formatValue(value)
        : numberFormat.value.format(value),
    isActivatable: (observation) =>
      typeof props.activatable === 'function'
        ? props.activatable(observation)
        : props.activatable === true,
    tableHref: (observation) => {
      const measured = asMeasured(observation)
      return measured && props.getValueHref?.(measured)
    },
  }
}

// ---- Values table ----------------------------------------------------------------------

/** Open state of the values table in `toggle` mode, and whether it is shown. */
export function useChartValuesTable(options: {
  readonly mode: () => 'toggle' | 'visible' | 'none'
  readonly open: () => boolean | undefined
  readonly defaultOpen?: boolean
  readonly onChange: (open: boolean) => void
}): {
  tableOpen: Readonly<Ref<boolean>>
  tableShown: ComputedRef<boolean>
  toggleTable: () => void
} {
  const tableOpen = useControllableState<boolean>({
    prop: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: options.onChange,
  })
  return {
    tableOpen,
    tableShown: computed(() => {
      const mode = options.mode()
      return mode === 'visible' || (mode === 'toggle' && tableOpen.value)
    }),
    toggleTable: () => {
      tableOpen.value = !tableOpen.value
    },
  }
}

// ---- Development warnings --------------------------------------------------------------

/** Each chart's own codes, so a warning names the component and its guide. */
export interface ChartWarningCodes {
  readonly duplicateKey: GhostCode
  readonly duplicateValue: GhostCode
  readonly droppedValue: GhostCode
  /** With `isOutside`. */
  readonly outsideDomain?: GhostCode
  readonly invalidDomain: GhostCode
}

/** The most series that a line, bar or combo chart supports. */
const MAX_SERIES = 8

/**
 * Reports too much data, dropped input, an unusable fixed domain and the first
 * value past a usable one. Call it inside a `process.env.NODE_ENV !== 'production'` check,
 * so consumer bundlers strip it and its messages.
 */
export function warnAboutChartData(options: {
  readonly codes: ChartWarningCodes
  readonly index: ComputedRef<ChartIndex>
  /** What the app passed, to report what the index leaves out. */
  readonly input?: () => Parameters<typeof findChartInputIssues>
  /** The fixed domain prop, used or not. */
  readonly domain: () => readonly [number, number] | undefined
  readonly isUsableDomain?: (domain: readonly [number, number]) => boolean
  /** Whether the value at a slot is drawn cut off by a usable domain. */
  readonly isOutside?: (
    slot: ChartSlot,
    value: number,
    domain: readonly [number, number],
  ) => boolean
  /** The component's name and the most points it supports. */
  readonly size?: readonly [component: string, maxPoints: number]
}): void {
  const { codes, index, isUsableDomain = isValidDomain, isOutside } = options
  const { outsideDomain } = codes
  if (options.size) {
    const [component, maxPoints] = options.size
    const limit = MAX_SERIES * maxPoints
    const count = computed(
      () => index.value.series.length * index.value.points.length,
    )
    // Again only after the chart was within the limit.
    watch(
      () => count.value > limit,
      (over) => {
        if (over)
          logGhostCode('GHOST256', {
            component,
            count: String(count.value),
            limit: String(limit),
          })
      },
      { immediate: true },
    )
  }
  watch(
    () => (options.input ? findChartInputIssues(...options.input()) : []),
    (issues) => {
      for (const issue of issues) {
        switch (issue.kind) {
          case 'duplicate-series':
          case 'duplicate-point':
            logGhostCode(codes.duplicateKey, {
              kind: issue.kind === 'duplicate-series' ? 'series' : 'point',
              key: issue.key,
            })
            break
          case 'duplicate-value':
            logGhostCode(codes.duplicateValue, {
              series: issue.seriesKey,
              point: issue.pointKey,
            })
            break
          case 'unknown-point':
            logGhostCode(codes.droppedValue, {
              series: issue.seriesKey,
              point: issue.pointKey,
              problem: 'names no point in points',
            })
            break
          case 'non-finite':
            logGhostCode(codes.droppedValue, {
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
    options.domain,
    (domain) => {
      if (domain === undefined || isUsableDomain(domain)) return
      logGhostCode(codes.invalidDomain, {
        low: String(domain[0]),
        high: String(domain[1]),
      })
    },
    { immediate: true },
  )
  if (!outsideDomain || !isOutside) return
  watch(
    () => [index.value, options.domain()] as const,
    ([idx, domain]) => {
      if (domain === undefined || !isUsableDomain(domain)) return
      for (const [seriesIndex, row] of idx.values.entries()) {
        for (const [pointIndex, value] of row.entries()) {
          if (
            value === undefined ||
            !isOutside({ seriesIndex, pointIndex }, value, domain)
          ) {
            continue
          }
          logGhostCode(outsideDomain, {
            series: idx.series[seriesIndex]?.key ?? '',
            point: idx.points[pointIndex]?.key ?? '',
            value: String(value),
            low: String(domain[0]),
            high: String(domain[1]),
          })
          return
        }
      }
    },
    { immediate: true },
  )
}

/**
 * Reports reference lines and bands that are dropped, and the first line that a
 * fixed domain leaves out. Same rules as `warnAboutChartData` for where to call it.
 */
export function warnAboutReferences(options: {
  readonly codes: Readonly<Record<'line' | 'band' | 'outside', GhostCode>>
  readonly lines: () => readonly LineChartReferenceLine[]
  readonly bands: () => readonly LineChartReferenceBand[]
  /** The fixed domain in use, if any. */
  readonly domain: () => readonly [number, number] | undefined
}): void {
  const { codes } = options
  watch(
    options.lines,
    (lines) => {
      lines.forEach((line, position) => {
        if (keepReferenceLines([line]).length > 0) return
        logGhostCode(codes.line, {
          prop: 'referenceLines',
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
    options.bands,
    (bands) => {
      bands.forEach((band, position) => {
        if (keepReferenceBands([band]).length > 0) return
        logGhostCode(codes.band, {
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
    [() => keepReferenceLines(options.lines()), options.domain],
    ([lines, domain]) => {
      if (!domain) return
      const [low, high] = domain
      const outside = lines.find(({ value }) => value < low || value > high)
      if (!outside) return
      logGhostCode(codes.outside, {
        label: outside.label,
        value: String(outside.value),
        low: String(low),
        high: String(high),
      })
    },
    { immediate: true },
  )
}
