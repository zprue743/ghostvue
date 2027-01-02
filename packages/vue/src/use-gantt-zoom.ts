import type { GanttRange } from '@ghostvue/core/gantt'
import {
  createDateTimeline,
  type CalendarDate,
  type TimelineTick,
} from '@ghostvue/core/timeline'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
} from 'vue'

import type { GanttBarLayout } from './gantt-model'
import type {
  GanttDirection,
  GanttMessages,
  GanttTimeScale,
} from './ghost-gantt'
import { useTimelineAxis, type TimelineAnchor } from './use-ghost-timeline'
import {
  timelineUnitsAt,
  type TimelineHeaderUnits,
} from './use-ghost-timeline-headers'

/*
 * The time axis of a chart (docs/components/gantt-spec.md#gantt-0-12-day-width).
 * CSS says how wide a day is until there is a number, from the application or from
 * a person who zooms. Another time scale gives the width back to CSS.
 */

export interface GanttZoomOptions {
  range: () => GanttRange
  timeScale: () => GanttTimeScale
  zoom: () => number | undefined
  defaultZoom: () => number | undefined
  minZoom: () => number
  maxZoom: () => number
  zoomable: () => boolean
  onUpdateZoom: (zoom: number) => void
  locale: () => string
  dir: () => GanttDirection | undefined
  messages: () => GanttMessages
  /** The element that scrolls. */
  view: () => HTMLElement | null
  table: () => HTMLElement | null
  /** As wide as the days of the range, and no wider. */
  plot: () => HTMLElement | null
  /** Width of the table while it covers the timeline. */
  getInset: () => number
  /** What stays in place when the time scale changes, in days. Otherwise the middle does. */
  getPlace: (range: GanttRange) => number | undefined
  /** Of all tasks, as far as they are in the range. */
  getBars: () => readonly GanttBarLayout[]
}

/** A bar can be dropped on a chosen date from this width of a day on, in pixels. */
const MIN_DRAG_WIDTH = 6

/** The smallest width of a day at which a zoom shows the units of a time scale. */
const SCALE_ZOOM = { day: 24, week: 7, month: 1.5, quarter: 0.4 }

const DAY_WIDTH = '--ghost-gantt-day-width'

const isSameRange = (a: GanttRange, b: GanttRange) =>
  a.start.compare(b.start) === 0 && a.finish.compare(b.finish) === 0

/*
 * Bars may animate a date change. On another range or scale every bar has a new
 * place, and one that slides there leaves the place that the scroll just kept.
 */
function finishBarTransitions(view: HTMLElement | null): void {
  // jsdom has no animations.
  if (!view || !('getAnimations' in view)) return
  for (const animation of view.getAnimations({ subtree: true })) {
    // Duck typed: the chart can be in a frame with its own constructors.
    const effect = animation.effect as KeyframeEffect | null
    if (
      'transitionProperty' in animation &&
      effect?.target?.parentElement?.matches('[data-part="lane"]')
    ) {
      animation.finish()
    }
  }
}

export function useGanttZoom(options: GanttZoomOptions) {
  const timeline = computed(() =>
    createDateTimeline({ ...options.range(), locale: options.locale() }),
  )

  /** A number sets the width, and CSS does not. */
  const isSet = shallowRef(
    (options.zoom() ?? options.defaultZoom()) !== undefined,
  )
  /**
   * The width that CSS has, while the chart glides back to it: until then a number
   * holds the width. 0 while it is not read yet.
   */
  const cssWidth = shallowRef<number>()
  const hasNumber = () => isSet.value || cssWidth.value !== undefined
  function keepNumber(): void {
    isSet.value = true
    cssWidth.value = undefined
  }

  /** Parts that draw at once, because a browser prints before Vue renders. */
  const printed = new Set<() => void>()
  const isPrinting = shallowRef(false)
  function onPrint({ type }: Event): void {
    isPrinting.value = type === 'beforeprint'
    for (const draw of printed) draw()
  }
  onMounted(() => {
    window.addEventListener('beforeprint', onPrint)
    window.addEventListener('afterprint', onPrint)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('beforeprint', onPrint)
    window.removeEventListener('afterprint', onPrint)
  })

  const axis = useTimelineAxis(
    {
      timeline,
      scroller: options.view,
      zoom: () => (isSet.value ? options.zoom() : undefined),
      onZoomChange(next) {
        keepNumber()
        options.onUpdateZoom(next)
      },
      zoomable: options.zoomable,
      // The first is only a guess, which the page corrects.
      defaultZoom: options.defaultZoom() ?? SCALE_ZOOM[options.timeScale()],
      get minZoom() {
        return options.minZoom()
      },
      get maxZoom() {
        return options.maxZoom()
      },
      dir: options.dir,
    },
    {
      inset: options.getInset,
      sizes: [options.plot, options.table],
      scrollAt(edge, isRtl) {
        const { left = edge, right = edge } =
          options.plot()?.getBoundingClientRect() ?? {}
        return isRtl ? right - edge : edge - left
      },
      readZoom(): number | undefined {
        const { width = 0 } = options.plot()?.getBoundingClientRect() ?? {}
        const next = width / timeline.value.length
        // Less is a rounding error of the browser.
        const isNew = next > 0 && Math.abs(next - zoom.value) > 0.01
        return isNew && !hasNumber() ? next : undefined
      },
      units: (): TimelineHeaderUnits => {
        const own = SCALE_ZOOM[options.timeScale()]
        // On the way from a few pixels to many, there would be too many days.
        const back = hasNumber() ? Math.min(own, zoom.value) : own
        return timelineUnitsAt(isSet.value ? zoom.value : back, false)
      },
      drawsAll: () => isPrinting.value,
    },
  )
  const { zoom, headers, zoomIn, zoomOut, fit } = axis.timeline

  /** Keeps a day where it is on the screen, or the middle when it is not in view. */
  function anchorAt(position = NaN): TimelineAnchor | undefined {
    const view = axis.look()
    if (!view) return
    const { scroll, width } = view
    const place = position * zoom.value - scroll
    const x = place >= 0 && place <= width ? place : width / 2
    return { position: (scroll + x) / zoom.value, x }
  }

  // ---- Back to the width of CSS -------------------------------------------------

  /*
   * Measured on a copy. Without its width the browser would move the scroll
   * position.
   */
  function readCssWidth(): number {
    const plot = options.plot()
    const { style } = plot?.parentElement ?? {}
    if (!plot || !style) return 0
    const number = style.getPropertyValue(DAY_WIDTH)
    style.removeProperty(DAY_WIDTH)
    const copy = plot.cloneNode() as HTMLElement
    copy.style.cssText = 'position:absolute;visibility:hidden'
    plot.before(copy)
    const { width } = copy.getBoundingClientRect()
    copy.remove()
    style.setProperty(DAY_WIDTH, number)
    return width / timeline.value.length || 0
  }

  watch(
    () => ({
      scale: options.timeScale(),
      zoom: options.zoom(),
      // A copy, because an application often changes more than one at once.
      range: { ...options.range() },
    }),
    (now, { scale, zoom: number, range }) => {
      const hasNewZoom = now.zoom !== number
      const hasNewRange = !isSameRange(now.range, range)
      if (hasNewZoom && now.zoom !== undefined) {
        keepNumber()
      } else if (hasNewZoom || now.scale !== scale) {
        const anchor = anchorAt(options.getPlace(range))
        isSet.value = false
        cssWidth.value = anchor && 0
        void nextTick(() => {
          // Somebody may have zoomed in the same update.
          if (cssWidth.value !== 0 || !anchor) return
          const width = readCssWidth()
          cssWidth.value = width
          if (width) {
            const position =
              anchor.position - now.range.start.compare(range.start)
            const place = { ...anchor, position }
            // Another range may have moved it already.
            axis.move(zoom.value, place, false)
            axis.move(width, place, true)
          }
          if (!width || width === zoom.value) cssWidth.value = undefined
        })
      } else if (!hasNewRange) {
        return
      }
      void nextTick(() => {
        finishBarTransitions(options.view())
      })
    },
  )
  watch(
    zoom,
    (next) => {
      if (next === cssWidth.value) cssWidth.value = undefined
    },
    { flush: 'sync' },
  )

  // ---- Header -------------------------------------------------------------------

  const formats = computed(() => {
    const format = (parts: Intl.DateTimeFormatOptions) => {
      const formatter = new Intl.DateTimeFormat(options.locale(), {
        ...parts,
        timeZone: 'UTC',
      })
      return (date: CalendarDate) => formatter.format(date.toDate('UTC'))
    }
    return {
      year: format({ year: 'numeric' }),
      month: format({ month: 'short' }),
      longMonth: format({ month: 'long', year: 'numeric' }),
    }
  })

  const cell = (
    { unit, start, from, to }: TimelineTick<CalendarDate>,
    isTop: boolean,
  ) => ({
    offset: from,
    days: to - from,
    label:
      unit === 'year'
        ? formats.value.year(start)
        : unit === 'quarter'
          ? options
              .messages()
              .quarter(Math.ceil(start.month / 3) as 1 | 2 | 3 | 4)
          : unit === 'month'
            ? formats.value[isTop ? 'longMonth' : 'month'](start)
            : String(start.day),
  })
  /** The two rows of the header, in whole day columns. */
  const header = computed(() => {
    const { top, bottom } = headers.value
    return {
      upper: top.map((tick) => cell(tick, true)),
      lower: bottom.map((tick) => cell(tick, false)),
      units: [top[0]?.unit, bottom[0]?.unit] as const,
    }
  })

  // ---- Zoom -----------------------------------------------------------------------

  function zoomToFit(): void {
    const bars = options.getBars()
    const from = Math.min(...bars.map(({ offset }) => offset))
    const to = Math.max(
      ...bars.map((bar) => bar.offset + (bar.kind === 'span' ? bar.days : 1)),
    )
    const { start, finish } = options.range()
    if (from < to) fit(start.add({ days: from }), start.add({ days: to - 1 }))
    else fit(start, finish)
  }

  /* By the key typed, then by its place: Option types other characters on a Mac. */
  const KEYS: Partial<Record<string, () => void>> = {
    '+': zoomIn,
    '=': zoomIn,
    Equal: zoomIn,
    '-': zoomOut,
    Minus: zoomOut,
    '0': zoomToFit,
    Digit0: zoomToFit,
  }
  function onKeydown(event: KeyboardEvent): void {
    if (!options.zoomable() || event.defaultPrevented) return
    // Windows reports AltGr, which types characters, as both.
    if (!event.altKey || event.ctrlKey || event.metaKey) return
    // Option with a minus is a dash there.
    if ((event.target as Element).closest('input,textarea,[contenteditable]')) {
      return
    }
    const run = KEYS[event.key] ?? KEYS[event.code]
    if (!run) return
    event.preventDefault()
    run()
  }

  return {
    timeline: axis.timeline,
    drawn: axis.drawn,
    length: computed(() => timeline.value.length),
    header,
    /** Width of a day while a number sets it. */
    width: computed(() => (hasNumber() ? zoom.value : undefined)),
    canDrag: computed(
      () =>
        (hasNumber() || axis.measured.value
          ? zoom.value
          : SCALE_ZOOM[options.timeScale()]) >= MIN_DRAG_WIDTH,
    ),
    zoomToFit,
    onKeydown,
    printed,
  }
}

export type GanttZoom = ReturnType<typeof useGanttZoom>
