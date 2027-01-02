import {
  computed,
  nextTick,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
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
  /** Units of the header while they do not follow from the zoom. */
  units?: () => TimelineHeaderUnits | undefined
}

/** The scroller as it is now. */
interface View {
  readonly element: HTMLElement
  readonly rtl: boolean
  /** `clientX` of the inline start of the visible part. */
  readonly edge: number
  readonly width: number
  /** Distance from the start of the range to `edge`. */
  readonly scroll: number
}

/** A date that stays at one place of the visible part. */
interface Anchor {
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

/** What only a GhostVue chart uses. */
export interface TimelineAxis<TDate> extends UseGhostTimelineReturn<TDate> {
  /** To the middle of the visible part, or to its inline start. */
  scrollTo: (date: TDate, isAtStart?: boolean) => void
  /** From where the last zoom goes to, not from where its glide is now. */
  zoomBy: (factor: number, options?: { clientX?: number }) => void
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

  function look(): View | undefined {
    const element = getScroller()
    if (!element) return
    const inset = surface.inset?.() ?? 0
    const width = element.clientWidth - inset
    // Not laid out, or the whole view is covered.
    if (width <= 0) return
    const rtl = resolveTextDirection(element, toValue(options.dir)) === 'rtl'
    const left = element.getBoundingClientRect().left + element.clientLeft
    const now = rtl ? -element.scrollLeft : element.scrollLeft
    if (!isPending && Math.abs(now - scrolled) >= 1) scrolled = now
    return {
      element,
      rtl,
      edge: rtl ? left + width : left + inset,
      width,
      scroll: scrolled,
    }
  }

  function measure(view: View): void {
    const from = view.scroll / zoom.value
    const span = view.width / zoom.value
    const last = measured.value
    if (last?.from !== from || last.span !== span) {
      measured.value = { from, span }
    }
  }
  function refresh(): void {
    const view = look()
    if (view) measure(view)
  }

  const clampScroll = (scroll: number, zoom: number, width: number) =>
    Math.max(0, Math.min(getTimeline().length * zoom - width, scroll))

  /** The width changes with the next render, and only then the scroll position can. */
  function show(view: View, nextZoom: number, scroll: number): void {
    zoom.value = nextZoom
    scrolled = clampScroll(scroll, nextZoom, view.width)
    measure({ ...view, scroll: scrolled })
    if (isPending) return
    isPending = true
    void nextTick(() => {
      isPending = false
      view.element.scrollLeft = view.rtl ? -scrolled : scrolled
    })
  }

  let stopGlide: (() => void) | undefined

  function glide(
    view: View,
    target: number,
    end: number,
    spring: { duration: number; easing: string },
  ): void {
    const from = zoom.value
    const start = view.scroll
    // The browser works out the spring, so any easing of CSS can be used.
    const effect = new KeyframeEffect(null, null, spring)
    const animation = new Animation(effect, document.timeline)
    animation.play()
    let frame = 0
    let last = start
    let moved = 0

    const step = () => {
      const { progress } = effect.getComputedTiming()
      const now = look()
      if (!now || typeof progress !== 'number') {
        stopGlide?.()
        zoom.value = target
        if (now) show(now, target, end + moved + now.scroll - last)
        return
      }
      // Equal steps to the eye: from 10 to 20 takes as long as from 20 to 40.
      const next = clampZoom(from * (target / from) ** progress)
      // In step with the zoom, which is what keeps the anchor in place.
      const share = target === from ? progress : (next - from) / (target - from)
      // People can scroll meanwhile.
      moved += now.scroll - last
      show(now, next, start + (end - start) * share + moved)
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

  const middleOf = (view: View): Anchor => ({
    position: (view.scroll + view.width / 2) / zoom.value,
    x: view.width / 2,
  })

  function move(
    target: number,
    anchor: Anchor | undefined,
    isGliding: boolean,
  ): void {
    stopGlide?.()
    goal = target
    const view = look()
    if (!view) {
      zoom.value = target
      return
    }
    const { position, x } = anchor ?? middleOf(view)
    const end = clampScroll(position * target - x, target, view.width)
    const spring = isGliding ? readSpring(view.element) : undefined
    if (spring) glide(view, target, end, spring)
    else show(view, target, end)
  }

  /** How to get to a zoom that comes in this tick. */
  let asked: { anchor: Anchor | undefined; isGliding?: boolean } | undefined
  function ask(next: typeof asked): void {
    asked = next
    // A value that comes later is not the answer to this. The render that brings
    // the answer may not be planned yet, so this waits for the one after.
    void nextTick()
      .then(() => nextTick())
      .then(() => {
        if (asked === next) asked = undefined
      })
  }

  function request(
    zoom: number,
    anchor: Anchor | undefined,
    isGliding: boolean,
  ): void {
    const target = clampZoom(zoom)
    if (target === goal || getProp() === undefined) {
      const isNew = target !== goal
      move(target, anchor, isGliding)
      if (isNew) options.onZoomChange?.(target)
      return
    }
    ask({ anchor, isGliding })
    options.onZoomChange?.(target)
  }

  watch(getProp, (next, previous) => {
    if (next === undefined || next === goal) return
    // The first width, for example one read from CSS, is no change to show.
    move(next, asked?.anchor, asked?.isGliding ?? previous !== undefined)
  })

  watch(
    getScroller,
    (element, _previous, onCleanup) => {
      if (!element) return
      refresh()
      element.addEventListener('scroll', refresh, { passive: true })
      const observer =
        typeof ResizeObserver === 'function'
          ? new ResizeObserver(refresh)
          : undefined
      observer?.observe(element)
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
  const offsetIn = (view: View, clientX: number) =>
    view.rtl ? view.edge - clientX : clientX - view.edge
  /** The same, for a pointer that may be over the table. */
  const placeIn = (view: View, clientX: number) =>
    Math.max(0, Math.min(view.width, offsetIn(view, clientX)))

  useTimelineGestures(
    () => (toValue(options.zoomable) === false ? undefined : getScroller()),
    (factor, fromX, toX) => {
      const view = look()
      if (!view) return
      const position = (view.scroll + placeIn(view, fromX)) / zoom.value
      const anchor = { position, x: placeIn(view, toX) }
      request(zoom.value * factor, anchor, false)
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
    return { from, to: Math.min(timeline.length, from + span) }
  })

  /** Changes only with each half screen, so that scrolling renders little. */
  const drawn = computed<{ from: number; to: number }>((last) => {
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
    if (!view || clientX === undefined) {
      request(target, undefined, true)
      return
    }
    const x = placeIn(view, clientX)
    request(target, { position: (view.scroll + x) / zoom.value, x }, true)
  }
  const zoomBy: TimelineAxis<TDate>['zoomBy'] = (factor, options) => {
    zoomTo(goal * factor, options)
  }

  return {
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
        view.width / (end - start),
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
  return useTimelineAxis(options)
}
