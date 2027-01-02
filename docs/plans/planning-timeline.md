# One timeline for Gantt and Scheduler: axis, scrolling and motion

**Status:** approved 2027-01-01 for 0.12.0 by @zprue743 in [PR #1481](https://github.com/zprue743/ghostvue/pull/1481), with decisions T1 to T4.
The axis and the zoom are built as [`useGhostTimeline`](../timeline.md). [`GhostGantt`](../components/gantt.md#zoom) and the [rows of `GhostScheduler`](../components/scheduler.md#rows) use them.
Their contracts are the additions for 0.12.0 of the [Gantt](/specs/gantt#gantt-additions-0-12) and the [Scheduler](/specs/scheduler#scheduler-additions-0-12).

**Related:** [pointer drag session](/plans/pointer-drag-session),
[shared contract for long lists](/plans/shared-row-virtualization#shared-contract),
[motion tokens](../architecture/tokens.md).

## Problem {#problem}

A new scale of the Gantt jumps, and every column of its range is drawn. The Scheduler has an axis of its own.
Both need the same three things: dates at the right place, a zoom that holds on to the date under the
pointer, and movement that can be interrupted. Two versions of that would drift apart.

## Axis {#axis}

In the new entry `@ghostvue/core/timeline`, without Vue:

```ts
export type TimelineUnit =
  'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'

/** One header cell or grid line. Positions are days from the start of the range. */
export interface TimelineTick<TDate> {
  readonly unit: TimelineUnit
  readonly start: TDate
  readonly from: number
  readonly to: number
}

export interface Timeline<TDate> {
  /** Length of the range in days. */
  readonly length: number
  /** Days from the start of the range. Outside the range it is below 0 or above `length`. */
  readonly positionOf: (date: TDate) => number
  /** The date at a position. */
  readonly dateAt: (position: number) => TDate
  /**
   * The ticks that touch `from` to `to`, and no others. `hours` is for the unit `hour`: ticks at
   * clock hours that it divides, such as 12, 3 and 6 AM for 3.
   */
  readonly ticks: (
    unit: TimelineUnit,
    from: number,
    to: number,
    hours?: 1 | 3 | 6,
  ) => readonly TimelineTick<TDate>[]
}

/** Whole days, each of the same width. `hour` has no ticks. For the Gantt. */
export function createDateTimeline(options: {
  /** Both dates are included. */
  readonly start: CalendarDate
  readonly finish: CalendarDate
  /** 0 is Sunday. @default from `locale` */
  readonly firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  readonly locale?: string
}): Timeline<CalendarDate>

/** Elapsed time in one zone. For the Scheduler. */
export function createZonedTimeline(options: {
  readonly start: ZonedDateTime
  /** Not included. */
  readonly end: ZonedDateTime
  readonly timeZone: string
  readonly firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  readonly locale?: string
}): Timeline<ZonedDateTime>
```

- **Clock changes.** In a zoned timeline each hour has the same width, so the day of a clock change is 23 or 25 hours
  wide, and no time is drawn twice or left out.
- **Right to left** is not part of the calculation. Positions count from the inline start.
- **Cost.** A call of `ticks` costs as much as the ticks it returns, whatever the length of the range.

## Zoom {#zoom}

In `@ghostvue/vue`:

```ts
export interface UseGhostTimelineOptions<TDate> {
  timeline: MaybeRefOrGetter<Timeline<TDate>>
  /** The element that scrolls. */
  scroller: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** Width of a day in CSS pixels. Without it the composable keeps its own. */
  zoom?: MaybeRefOrGetter<number | undefined>
  /** With the target when a glide starts. With the wheel and two fingers at most once in a frame. */
  onZoomChange?: (zoom: number) => void
  /** `false` leaves the wheel, two fingers and keys alone. The functions still zoom. @default true */
  zoomable?: MaybeRefOrGetter<boolean | undefined>
  /** @default 36 */
  defaultZoom?: number
  /** @default 0.2 */
  minZoom?: number
  /** @default 120 */
  maxZoom?: number
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>
}

export interface UseGhostTimelineReturn<TDate> {
  /** As it is on the screen now, also during a glide. */
  zoom: Readonly<Ref<number>>
  /** The visible part, in days from the start. */
  visible: Readonly<Ref<{ readonly from: number; readonly to: number }>>
  /** Ticks for the two header rows, for the visible part. */
  headers: ComputedRef<{
    readonly top: readonly TimelineTick<TDate>[]
    readonly bottom: readonly TimelineTick<TDate>[]
  }>
  /** Glides. The date in the middle stays, or the one at `clientX`. */
  zoomTo: (zoom: number, options?: { clientX?: number }) => void
  zoomIn: () => void
  zoomOut: () => void
  /** Shows these dates from edge to edge. */
  fit: (from: TDate, to: TDate) => void
  scrollTo: (date: TDate) => void
  /** The date under a point of the screen. */
  dateAtPoint: (clientX: number) => TDate
  /**
   * Pixels from the inline start of the range to the start of the date, as it is on the screen now.
   * Reactive, so an own part that uses it follows a zoom in each frame.
   */
  xOf: (date: TDate) => number
}
```

| Width of a day | Top row | Bottom row    | Used by        |
| -------------- | ------- | ------------- | -------------- |
| 960px and more | Day     | Each hour     | Scheduler only |
| 320 to 960px   | Day     | Every 3 hours | Scheduler only |
| 160 to 320px   | Day     | Every 6 hours | Scheduler only |
| 24 to 160px    | Month   | Day           | both           |
| 7 to 24px      | Month   | Week          | both           |
| 1.5 to 7px     | Year    | Month         | both           |
| 0.4 to 1.5px   | Year    | Quarter       | Gantt          |
| under 0.4px    | none    | Year          | Gantt          |

- **Without a number** the width can come from CSS. Then the composable reads it in the page, and the component says which units are in the header. The [Gantt](/specs/gantt#gantt-0-12-day-width) needs that for the widths that applications set today.
- **Input.** `Ctrl` or `Cmd` with the wheel, which is also what a pinch on a trackpad sends, two fingers on a touch
  screen, and the functions above for buttons and keys. A plain wheel scrolls.
- **The anchor** is the date under the pointer or between the fingers. It stays within 1px through the
  whole movement, except where the range ends.
- **Labels stay in view.** The label of a top cell sticks to the visible edge until its cell ends.
- **A label that does not fit** is left out, never cut.
- **Server.** The server draws the headers from `defaultZoom` or `zoom` for the first 60 ticks of the range, and the first
  client render is the same.

## One scroll surface {#scrolling}

- **Rows can't come apart.** Table and timeline are in one element that scrolls in both directions. The
  table stays at the inline start with `position: sticky`. No script copies a scroll position from one side to
  the other for rows, because that is late by a frame in a fast scroll.
- **Native scrolling** keeps momentum, touch, the scrollbars of the system and the scroll keys of the browser.
- **Only what is visible is drawn:** the ticks in view plus one screen on each side.

### Wide tables {#wide-tables}

When the columns are wider than the table's part of the screen, the table scrolls sideways on its own. An element that scrolls inside the
surface can't do that: the table's header would no longer stick to the top, and the scrollbar would be at the end of all rows. So:

- **The table clips** with `overflow: clip`, which makes no scroll container. Its header and its rows stay parts of the one surface.
- **One offset** moves the header cells and the cells of all rows together, as a transform. So a header can't come apart from its column. Task is not moved and stays in view.
- **A scrollbar of the browser** sticks to the lower edge of the surface, as wide as the table, and gives the offset. It is there only when the columns don't fit, is no Tab stop and is hidden from assistive technology.
- **Other ways to move it:** a sideways wheel or finger over the table, and the focus, which brings its column into view without moving the timeline.

Tried with 200 rows in a page that was not kept, in Chromium, Firefox and WebKit, left to right and right to left, after scrolling 3,000px down and 900px sideways with the table at its end: the header was at the top, the table at the start and the scrollbar
at the bottom, each within 0.1px, headers and cells had no difference, and a focused cell moved nothing by itself. Wheel, touch and screen readers were not tried.

## Motion {#motion}

| What moves                                          | How                                                                                                  |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| A bar, event, edge or divider under the pointer     | Follows it in the same frame, without easing. The dates or the time it would get are marked in place |
| Tasks that move with it, and links                  | Glide to each new date with `--ghost-motion-spring-snappy`                                           |
| Release, rejection, undo, and new data from the app | The same spring, from where the item is on screen                                                    |
| Zoom by button, key or `fit`                        | `--ghost-motion-spring-gentle`. Wheel and pinch follow the fingers                                   |
| Rows on expand, collapse, add, delete and reorder   | Rows glide and fade with `--ghost-motion-duration-moderate`                                          |
| Another view of the Scheduler, or another `range`   | Cross-fades with `--ghost-motion-fade-duration`. Nothing slides                                      |
| Header units at a zoom level where they change      | Cross-fade with `--ghost-motion-fade-duration`                                                       |

- **Always interruptible.** A new movement starts where the item is on the screen at that moment. Nothing waits for a
  movement to end: input, focus, requests and announcements happen at once.
- **Links follow their bars** in every frame, also while both ends move.
- **Never animated:** the first render, scrolling, the row window mounting rows, a change of `locale` or `dir`, and print.
- **Off screen.** Items that are out of view before and after don't move. One that comes from far away starts at
  the edge of the view.
- **Reduced motion.** With the system setting, or `--ghost-motion-intensity: 0`, everything except what is under the pointer is at
  its place at once.
- **Without a recipe** the headless parts do not move by themselves. Zoom is then a jump to the same
  end state, with the anchor in place.

## Evidence {#evidence}

| Must hold                                                         | Would break it                         | Evidence                                                                                                                                                    |
| ----------------------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A position turned into a date and back is the same position       | An hour is lost in March               | Unit: each day of four years, both clock changes in three zones, leap days, weeks that start on Sunday, Monday and Saturday                                 |
| The anchor stays within 1px                                       | The chart slides away while zooming    | Browser: wheel and buttons in Chromium, Firefox and WebKit, left to right and right to left, near both ends and in the middle; pinch in Chromium and WebKit |
| Ten years draw only the visible columns                           | 3,650 header cells                     | Browser: number of ticks at each level                                                                                                                      |
| The header of a wide table stays at the top and over its columns  | The table is a scroll container        | Browser: the positions above, in three engines, with wheel, finger, scrollbar and focus                                                                     |
| Server and first client render agree                              | Header cells appear twice              | The hydration test                                                                                                                                          |
| A movement that is interrupted halfway never jumps                | The bar starts again from its old date | Browser: a second change at half time, positions of ten frames                                                                                              |
| Nothing moves with reduced motion                                 | A long glide after undo                | Browser: with the setting, the end state after one frame                                                                                                    |
| Zoom and scroll at 60 frames per second with 1,000 items in range | A frame of 40 ms                       | Measured on the machine named in the pull request: no more than 1 in 20 frames over 17 ms                                                                   |

Pinch in Firefox, real touch screens and trackpads, and screen readers are checked by hand. No check is recorded yet.

## Size {#size}

Limits, compressed, for our own code, without the date library: `@ghostvue/core/timeline` 2 kB, and `useGhostTimeline` with it
5 kB. An app that uses neither chart loads neither. Measured: 1 kB and 3.7 kB.

The size check counts the date library too. `createDateTimeline` is 1.2 kB with the part it needs. `createZonedTimeline` is
5.3 kB, mostly time zone rules that an app with the Scheduler already has. Both have a limit of their own, so the check fails
if `createDateTimeline`, which the Gantt will use, starts to load those rules.

## Decisions for review {#decisions}

1. **T1: One native scroll surface,** with the table held in place by the browser. Alternative: two elements that copy each
   other's position, which come apart for a frame in a fast scroll.
2. **T2: Zoom is a number,** the width of a day, and the units follow from it. Alternative: a list of named levels, which
   can only jump or stop between them.
3. **T3: Elapsed time for hours.** Alternative: 24 equal hours for each day, which draws two hours on top of each other
   in autumn.
4. **T4: Zoom with the wheel needs `Ctrl` or `Cmd`.** Alternative: the plain wheel, which traps people who scroll the page.
