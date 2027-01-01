import type { Timeline, TimelineTick } from '@ghostvue/core/timeline'
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue'

/** Options for {@link useGhostTimeline}. */
export interface UseGhostTimelineOptions<TDate> {
  /** From `createDateTimeline` or `createZonedTimeline` of `@ghostvue/core/timeline`. */
  timeline: MaybeRefOrGetter<Timeline<TDate>>
  /**
   * The element that scrolls. The range starts at the inline start of its
   * content and is `timeline.length * zoom` pixels wide.
   */
  scroller: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** Width of a day in CSS pixels. Without it the composable keeps its own. */
  zoom?: MaybeRefOrGetter<number | undefined>
  /**
   * With the target when a glide starts. With the wheel and two fingers at
   * most once in a frame. Set `zoom` to the value to accept it.
   */
  onZoomChange?: (zoom: number) => void
  /**
   * `false` leaves the wheel and two fingers to the browser. The functions
   * still zoom.
   * @default true
   */
  zoomable?: MaybeRefOrGetter<boolean | undefined>
  /**
   * The first width of a day, without `zoom`.
   * @default 36
   */
  defaultZoom?: number
  /**
   * The smallest width of a day.
   * @default 0.2
   */
  minZoom?: number
  /**
   * The largest width of a day. Hours show from 160.
   * @default 120
   */
  maxZoom?: number
  /** Read from the scroller's computed `direction` without it. */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>
}

/** What {@link useGhostTimeline} returns. */
export interface UseGhostTimelineReturn<TDate> {
  /** Width of a day as it is on the screen now, also during a glide. */
  zoom: Readonly<Ref<number>>
  /** The visible part, in days from the start. */
  visible: Readonly<Ref<{ readonly from: number; readonly to: number }>>
  /**
   * Ticks for the two header rows, for the visible part and a screen on each
   * side. On the server and in the first client render, the first 60.
   */
  headers: ComputedRef<{
    readonly top: readonly TimelineTick<TDate>[]
    readonly bottom: readonly TimelineTick<TDate>[]
  }>
  /** Glides. The date in the middle stays, or the one at `clientX`. */
  zoomTo: (zoom: number, options?: { clientX?: number }) => void
  /** Glides to a width of a day that is half as large again. */
  zoomIn: () => void
  /** The way back from {@link zoomIn}. */
  zoomOut: () => void
  /** Shows these dates from edge to edge. */
  fit: (from: TDate, to: TDate) => void
  /** Puts a date in the middle, without a glide. */
  scrollTo: (date: TDate) => void
  /** The date under a point of the screen. */
  dateAtPoint: (clientX: number) => TDate
  /**
   * Pixels from the inline start of the range to the start of the date, as it is on the screen now.
   * Reactive, so an own part that uses it follows a zoom in each frame.
   */
  xOf: (date: TDate) => number
}
