import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type Ref,
} from 'vue'

import type {
  UseGhostTimelineOptions,
  UseGhostTimelineReturn,
} from './ghost-timeline'
import { prefersReducedMotion } from './reduced-motion'
import { resolveTextDirection } from './text-direction'
import { useTimelineGestures } from './use-ghost-timeline-gestures'
import {
  initialTimelineEnd,
  timelineHeaders,
  timelineUnitsAt,
  type TimelineHeaderUnits,
} from './use-ghost-timeline-headers'

/** One press of a button or key. */
const ZOOM_STEP = 1.5

/** What only a GhostVue chart can tell about its surface. */
export interface TimelineSurface {
  /** Width of what covers the inline start, such as a sticky table. */
  inset?: () => number
  /**
   * Pixels from the start of the range to `edge`, a `clientX`. There can be the same
   * free space at both ends of it. Without this the range is all that scrolls.
   */
  scrollAt?: (edge: number, isRtl: boolean) => number
  /** How wide a day is while CSS says so, if that is not what `zoom` says. */
  readZoom?: () => number | undefined
  /** Elements whose size says something of this. */
  sizes?: (() => HTMLElement | null)[]
  /** Units of the header while they do not follow from the zoom. */
  units?: () => TimelineHeaderUnits | undefined
  /** Whether to draw the whole range, for example to print it. */
  drawsAll?: () => boolean
}

/** The scroller as it is now. */
export interface TimelineView {
  readonly element: HTMLElement
  readonly rtl: boolean
  /** `clientX` of the inline start of the visible part. */
  readonly edge: number
  readonly width: number
  /** Distance from the start of the range to `edge`. Below 0 in the free space. */
  readonly scroll: number
  /** Free space at each end of the range. */
  readonly space: number
}

/** A date that stays at one place of the visible part. */
export interface TimelineAnchor {
  readonly position: number
  /** Pixels from the inline start of the visible part. */
  readonly x: number
}

/**
 * The theme's gentle spring for an element, or nothing where nothing should
 * move: with reduced motion, a motion intensity of 0, or without a theme.
 *
 * Only a real property resolves the `calc()` in the duration, hence the
 * element that never gets painted. Without the variables the whole value is
 * invalid, and the duration is 0.
 */
function readSpring(
  element: HTMLElement,
): { duration: number; easing: string } | undefined {
  if (prefersReducedMotion() || typeof KeyframeEffect !== 'function') return
  const probe = element.appendChild(document.createElement('i'))
  probe.style.transition =
    'none var(--ghost-motion-spring-gentle-duration) var(--ghost-motion-spring-gentle)'
  const style = getComputedStyle(probe)
  const duration = parseFloat(style.transitionDuration) * 1000
  const easing = style.transitionTimingFunction
  probe.remove()
  return duration > 0 ? { duration, easing } : undefined
}

/** {@link useGhostTimeline} with what only the code of a GhostVue chart uses. */
export interface ChartTimeline<TDate> extends UseGhostTimelineReturn<TDate> {
  /** To the middle of the visible part, or to its inline start. */
  scrollTo: (date: TDate, isAtStart?: boolean) => void
  /** From where the last zoom goes to, not from where its glide is now. */
  zoomBy: (factor: number, options?: { clientX?: number }) => void
}

/** What only a GhostVue chart uses. */
export interface TimelineAxis<TDate> {
  readonly timeline: ChartTimeline<TDate>
  /** Days of the range to draw: those in view, with a screen on each side. */
  readonly drawn: Readonly<Ref<{ readonly from: number; readonly to: number }>>
  /** In days. Nothing until the chart has been laid out, so never on the server. */
  readonly measured: Readonly<Ref<{ from: number; span: number } | undefined>>
  readonly look: () => TimelineView | undefined
  /** Zooms, also past the limits, and asks nobody. */
  readonly move: (
    zoom: number,
    anchor: TimelineAnchor | undefined,
    isGliding: boolean,
  ) => void
}

/**
 * {@link useGhostTimeline} with what a chart adds to it.
 */
export function useTimelineAxis<TDate>(
  options: UseGhostTimelineOptions<TDate>,
  surface: TimelineSurface = {},
): TimelineAxis<TDate> {
  const getTimeline = () => toValue(options.timeline)
  const getScroller = () => toValue(options.scroller)
  // `|| 0` turns NaN into the smallest zoom instead of an empty chart.
  const clampZoom = (zoom: number) =>
    Math.min(
      options.maxZoom ?? 120,
      Math.max(options.minZoom ?? 0.2, zoom || 0),
    )
  const getProp = () => {
    const zoom = toValue(options.zoom)
    return zoom === undefined ? undefined : clampZoom(zoom)
  }

  const zoom = shallowRef(getProp() ?? clampZoom(options.defaultZoom ?? 36))
  /** Where the running glide ends, or `zoom`. */
  let goal = zoom.value

  /** In days. Nothing before the first measurement, also on the server. */
  const measured = shallowRef<{ from: number; span: number }>()
  /**
   * Where the surface should be. Browsers round `scrollLeft`, and a rounding
   * error in each step of a zoom would add up.
   */
  let scrolled = 0
  /** `scrolled` still has to wait for the new width of the content. */
  let isPending = false

  function look(): TimelineView | undefined {
    const element = getScroller()
    if (!element) return
    const inset = surface.inset?.() ?? 0
    const width = element.clientWidth - inset
    // Not laid out, or the whole view is covered.
    if (width <= 0) return
    const rtl = resolveTextDirection(element, toValue(options.dir)) === 'rtl'
    const left = element.getBoundingClientRect().left + element.clientLeft
    const edge = rtl ? left + width : left + inset
    const scrollLeft = rtl ? -element.scrollLeft : element.scrollLeft
    const now = surface.scrollAt?.(edge, rtl) ?? scrollLeft
    if (!isPending && Math.abs(now - scrolled) >= 1) scrolled = now
    return {
      element,
      rtl,
      edge,
      width,
      scroll: scrolled,
      space: scrollLeft - now,
    }
  }

  function measure({ width }: TimelineView): void {
    const from = scrolled / zoom.value
    const span = width / zoom.value
    const last = measured.value
    if (last?.from !== from || last.span !== span) {
      measured.value = { from, span }
    }
  }
  function refresh(): void {
    const own = surface.readZoom?.()
    if (own) zoom.value = goal = own
    const view = look()
    if (view) measure(view)
  }

  const clampScroll = (
    scroll: number,
    zoom: number,
    { width, space }: TimelineView,
  ) =>
    Math.max(
      -space,
      Math.min(
        // Free space is measured in rounded pixels, so the end can be a pixel
        // further. The browser stops there.
        getTimeline().length * zoom + (space && space + 1) - width,
        scroll,
      ),
    )

  /** The width changes with the next render, and only then the scroll position can. */
  function show(view: TimelineView, nextZoom: number, scroll: number): void {
    zoom.value = nextZoom
    scrolled = clampScroll(scroll, nextZoom, view)
    measure(view)
    if (isPending) return
    isPending = true
    void nextTick(() => {
      isPending = false
      const { element } = view
      const to = (scrolled + view.space) * (view.rtl ? -1 : 1)
      const jump = (left: number) => {
        // Also where the page has `scroll-behavior: smooth`.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- jsdom has no `scrollTo`.
        element.scrollTo?.({ left, behavior: 'instant' })
      }
      jump(to)
      // Safari cuts off the fraction, which is up to a pixel.
      if (Math.abs(element.scrollLeft - to) > 0.5) jump(Math.round(to))
    })
  }

  let stopGlide: (() => void) | undefined

  function glide(
    target: number,
    { scroll }: TimelineView,
    end: number,
    spring: { duration: number; easing: string },
  ): void {
    const from = zoom.value
    // The browser works out the spring, so any easing of CSS can be used.
    const effect = new KeyframeEffect(null, null, spring)
    const animation = new Animation(effect)
    animation.play()
    const way = end - scroll
    let start = scroll
    let last = scroll
    let frame = 0

    const step = () => {
      const { progress } = effect.getComputedTiming()
      const now = look()
      // People can scroll meanwhile.
      if (now) start += now.scroll - last
      if (!now || typeof progress !== 'number') {
        stopGlide?.()
        zoom.value = target
        if (now) show(now, target, start + way)
        return
      }
      // Equal steps to the eye: from 10 to 20 takes as long as from 20 to 40.
      const next = from * (target / from) ** progress
      // In step with the zoom, which is what keeps the anchor in place.
      const share = target === from ? progress : (next - from) / (target - from)
      show(now, next, start + way * share)
      last = scrolled
      frame = requestAnimationFrame(step)
    }
    stopGlide = () => {
      cancelAnimationFrame(frame)
      animation.cancel()
      stopGlide = undefined
    }
    frame = requestAnimationFrame(step)
  }

  function move(
    target: number,
    anchor: TimelineAnchor | undefined,
    isGliding: boolean,
  ): void {
    stopGlide?.()
    goal = target
    const view = look()
    if (!view) {
      zoom.value = target
      return
    }
    // Otherwise around the middle.
    const x = anchor ? anchor.x : view.width / 2
    const position = anchor?.position ?? (view.scroll + x) / zoom.value
    const end = clampScroll(position * target - x, target, view)
    const spring = isGliding ? readSpring(view.element) : undefined
    if (spring) glide(target, view, end, spring)
    else show(view, target, end)
  }

  /** How to get to a zoom that comes in this tick. */
  let asked:
    { anchor: TimelineAnchor | undefined; isGliding?: boolean } | undefined
  function ask(next: typeof asked): void {
    asked = next
    // A value that comes later is not the answer to this. The render that brings
    // the answer may not be planned yet, so this waits for the one after.
    void nextTick(nextTick).then(() => {
      if (asked === next) asked = undefined
    })
  }

  function request(
    zoom: number,
    anchor: TimelineAnchor | undefined,
    isGliding: boolean,
  ): void {
    const target = clampZoom(zoom)
    const isNew = target !== goal
    if (isNew && getProp() !== undefined) ask({ anchor, isGliding })
    else move(target, anchor, isGliding)
    if (isNew) options.onZoomChange?.(target)
  }

  watch(getProp, (next, previous) => {
    if (next === undefined || next === goal) return
    // The first width, for example one read from CSS, is no change to show.
    move(
      next,
      asked?.anchor,
      asked?.isGliding ?? (previous !== undefined || !!surface.readZoom),
    )
  })

  watch(
    [getScroller, ...(surface.sizes ?? [])],
    (elements, _previous, onCleanup) => {
      const [element] = elements
      if (!element) return
      refresh()
      element.addEventListener('scroll', refresh, { passive: true })
      const observer =
        typeof ResizeObserver === 'function'
          ? new ResizeObserver(refresh)
          : undefined
      for (const entry of elements) if (entry) observer?.observe(entry)
      onCleanup(() => {
        element.removeEventListener('scroll', refresh)
        observer?.disconnect()
      })
    },
    { immediate: true, flush: 'post' },
  )
  watch(
    () => [getTimeline(), toValue(options.dir), surface.inset?.()],
    refresh,
    { flush: 'post' },
  )
  onScopeDispose(() => stopGlide?.())

  /** Pixels from the inline start of the visible part to a point of the screen. */
  const offsetIn = (view: TimelineView, clientX: number) =>
    view.rtl ? view.edge - clientX : clientX - view.edge
  /** Brings what is at `fromX` to `toX`. The pointer may be over the table. */
  function drag(view: TimelineView, fromX: number, toX = fromX) {
    const place = (clientX: number) =>
      Math.max(0, Math.min(view.width, offsetIn(view, clientX)))
    return {
      position: (view.scroll + place(fromX)) / zoom.value,
      x: place(toX),
    }
  }

  useTimelineGestures(
    () => (toValue(options.zoomable) === false ? undefined : getScroller()),
    (factor, fromX, toX) => {
      const view = look()
      if (view) request(zoom.value * factor, drag(view, fromX, toX), false)
    },
  )

  /** Whether dates are moments in time. Otherwise each one is a whole day. */
  const hasHours = computed(() => 'hour' in (getTimeline().dateAt(0) as object))
  const units = computed(
    () => surface.units?.() ?? timelineUnitsAt(zoom.value, hasHours.value),
  )

  const visible = computed(() => {
    const timeline = getTimeline()
    if (!measured.value) {
      return { from: 0, to: initialTimelineEnd(timeline, units.value) }
    }
    const { from, span } = measured.value
    return {
      from: Math.max(0, from),
      to: Math.min(timeline.length, from + span),
    }
  })

  /** Changes only with each half screen, so that scrolling renders little. */
  const drawn = computed<{ from: number; to: number }>((last) => {
    if (surface.drawsAll?.()) return { from: 0, to: getTimeline().length }
    if (!measured.value) return visible.value
    const { from, span } = measured.value
    const half = span / 2
    const next = {
      from: Math.floor(from / half) * half - span,
      to: Math.ceil((from + span) / half) * half + span,
    }
    return last?.from === next.from && last.to === next.to ? last : next
  })

  const zoomTo: UseGhostTimelineReturn<TDate>['zoomTo'] = (
    target,
    { clientX } = {},
  ) => {
    // The same target again would only start the glide over.
    if (clampZoom(target) === goal) return
    const view = look()
    const isPlaced = view && clientX !== undefined
    request(target, isPlaced ? drag(view, clientX) : undefined, true)
  }
  const zoomBy: ChartTimeline<TDate>['zoomBy'] = (factor, options) => {
    zoomTo(goal * factor, options)
  }

  const timeline: ChartTimeline<TDate> = {
    zoom,
    visible,
    headers: computed(() =>
      timelineHeaders(
        getTimeline(),
        units.value,
        drawn.value.from,
        drawn.value.to,
      ),
    ),
    zoomTo,
    zoomBy,
    zoomIn() {
      zoomBy(ZOOM_STEP)
    },
    zoomOut() {
      zoomBy(1 / ZOOM_STEP)
    },
    fit(from, to) {
      const view = look()
      if (!view) return
      const { positionOf } = getTimeline()
      const start = positionOf(from)
      const end = positionOf(to) + (hasHours.value ? 0 : 1)
      request(
        // A table that scrolls away is free space too, but is no reason to shrink.
        Math.max(view.width / 2, view.width - 2 * view.space) / (end - start),
        { position: (start + end) / 2, x: view.width / 2 },
        true,
      )
    },
    scrollTo(date, isAtStart) {
      const view = look()
      if (!view) return
      const anchor = {
        position:
          getTimeline().positionOf(date) +
          (isAtStart || hasHours.value ? 0 : 0.5),
        x: isAtStart ? 0 : view.width / 2,
      }
      show(view, zoom.value, anchor.position * zoom.value - anchor.x)
      // A zoom that is still going goes on from there, around the new date. So
      // does one that the app sets together with it.
      if (stopGlide) move(goal, anchor, true)
      ask({ anchor })
    },
    dateAtPoint(clientX) {
      const view = look()
      return getTimeline().dateAt(
        view ? (view.scroll + offsetIn(view, clientX)) / zoom.value : 0,
      )
    },
    xOf: (date) => getTimeline().positionOf(date) * zoom.value,
  }

  return {
    timeline,
    drawn,
    move,
    measured,
    look,
  }
}

/**
 * A time axis that scrolls and zooms: the ticks to draw, where a date is, and a
 * zoom that keeps the date under the pointer in place. It renders nothing.
 *
 * `Ctrl` or `Cmd` with the wheel, a pinch on a trackpad and two fingers on a
 * touch screen zoom by themselves. Give `zoomIn` and `zoomOut` buttons or keys
 * too, for people who use none of these.
 */
export function useGhostTimeline<TDate>(
  options: UseGhostTimelineOptions<TDate>,
): UseGhostTimelineReturn<TDate> {
  return useTimelineAxis(options).timeline
}
