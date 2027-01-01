# useGhostTimeline

`useGhostTimeline` gives a chart of your own a time axis that scrolls and zooms:
a room plan, a roadmap, the shifts of a week. It tells you which header cells to
draw and where a date is, and it keeps the date under the pointer in place while
people zoom. It renders nothing. For tasks with dependencies use
[`GhostGantt`](./components/gantt.md), and for appointments
[`GhostScheduler`](./components/scheduler.md).

## Ten years in one row {#ten-years}

<GhostExample id="timeline/ten-years" />

- Hold `Ctrl` or `Cmd` and turn the wheel over the chart, or pinch. Without the
  key the wheel scrolls the page as always.
- A name shows its renovation from edge to edge.
- With focus in the chart, `+` and `-` zoom and the arrow keys scroll.

## The range {#range}

```bash
pnpm add @ghostvue/core @internationalized/date
```

`createDateTimeline` is for whole days, all equally wide. `finish` is the last day, and it is
included:

```ts
import { CalendarDate } from '@internationalized/date'
import { createDateTimeline } from '@ghostvue/core/timeline'

const timeline = createDateTimeline({
  start: new CalendarDate(2027, 1, 1),
  finish: new CalendarDate(2027, 12, 31),
})
```

`createZonedTimeline` is for times of day. It needs a time zone, and `end` is not
part of the range:

```ts
import { parseZonedDateTime } from '@internationalized/date'
import { createZonedTimeline } from '@ghostvue/core/timeline'

const timeline = createZonedTimeline({
  start: parseZonedDateTime('2027-03-08T00:00[America/Chicago]'),
  end: parseZonedDateTime('2027-03-15T00:00[America/Chicago]'),
  timeZone: 'America/Chicago',
})
```

Every hour is equally wide. The day when clocks go forward is 23 hours wide and
the day when they go back 25, so nothing is drawn twice or left out.

A new range is a new timeline. Put it in a `computed` and pass that.

Weeks start on the usual day of `locale`, which is `'en-US'` unless you set it.
`firstDayOfWeek` sets the day itself.

## Draw it {#draw}

Pass the element that scrolls. Inside it, one element is as wide as the range:

```vue
<script setup lang="ts">
const { zoom, headers, xOf, zoomIn, zoomOut } = useGhostTimeline({
  timeline,
  scroller: useTemplateRef<HTMLElement>('scroller'),
})
</script>

<template>
  <div ref="scroller" class="scroller">
    <div :style="{ inlineSize: `${timeline.length * zoom}px` }">…</div>
  </div>
</template>
```

- `zoom` is the width of a day in pixels.
- `headers.top` and `headers.bottom` are the cells of two header rows. A cell
  runs from `from * zoom` to `to * zoom`. Only what is in view is there, and a
  screen on each side, so ten years cost no more than a month.
- `xOf(date)` is where a date starts. Place your items with `inset-inline-start`
  rather than `left`, and the chart also reads from right to left.
- `dateAtPoint(event.clientX)` is the date under the pointer.

### Many items {#many-items}

`xOf` changes in each frame of a zoom, and so does the style of each item that
uses it. For more than a few dozen items, give places and widths in percent of
the range. Then only the one wide element changes, and the browser moves the
rest:

```ts
const start = (timeline.positionOf(item.start) / timeline.length) * 100
// { insetInlineStart: `${start}%` }
```

### Header units {#units}

The units of the headers follow from the zoom:

| Width of a day  | Top row | Bottom row    |
| --------------- | ------- | ------------- |
| 960px or more   | Day     | Hours         |
| 320 to 960px    | Day     | Every 3 hours |
| 160 to 320px    | Day     | Every 6 hours |
| 24 to 160px     | Month   | Day           |
| 7 to 24px       | Month   | Week          |
| 1.5 to 7px      | Year    | Month         |
| 0.4 to 1.5px    | Year    | Quarter       |
| Less than 0.4px | None    | Year          |

Whole days have no hours, so they stay with months and days. The largest zoom is
120 pixels a day unless you set `maxZoom`. Raise it to show hours.

On the server and in the first client render there are the first 60 cells, because
nothing knows the width of the chart yet.

## Zoom {#zoom}

`zoomIn`, `zoomOut` and `zoomTo` keep the date in the middle.
`zoomTo(20, { clientX })` keeps the one at a point. `fit(from, to)` shows two
dates from edge to edge. `scrollTo(date)` puts a date in the middle and does not
zoom.

To keep the zoom yourself, for example in the address of the page, pass `zoom`
and set it in `onZoomChange`:

```ts
const zoom = ref(36)
useGhostTimeline({
  timeline,
  scroller,
  zoom,
  onZoomChange: (next) => (zoom.value = next),
})
```

`onZoomChange` has the final value as soon as a movement starts. Leave your value
as it is to refuse the change.

### Movement {#motion}

The functions glide with the spring of the theme: `--ghost-motion-spring-gentle`
and `--ghost-motion-spring-gentle-duration`, read from the scroller. Another zoom
in the middle of it goes on from where the chart is. Without these variables, and
when people ask for less motion, the chart is at its new place at once. The wheel
and two fingers never glide, they follow the hand.

## Accessibility {#accessibility}

The composable has no markup, so these are yours:

- Give the scroller `role="region"`, a name and `tabindex="0"`. Then the arrow
  keys scroll it.
- Show buttons for `zoomIn` and `zoomOut`. Not everyone can pinch or hold a key
  and turn a wheel. `zoomable: false` turns both gestures off.
- Write the dates of each item as text. A position says nothing to a screen
  reader, and the header only has the cells in view.

## Options {#options}

| Option         | Type                     | Default       | What it does                                         |
| -------------- | ------------------------ | ------------- | ---------------------------------------------------- |
| `timeline`     | `Timeline`               |               | The range                                            |
| `scroller`     | `HTMLElement`            |               | The element that scrolls                             |
| `zoom`         | `number`                 |               | Width of a day, when you keep it                     |
| `onZoomChange` | `(zoom: number) => void` |               | A new zoom, at most once in a frame                  |
| `zoomable`     | `boolean`                | `true`        | The wheel and two fingers. The functions always work |
| `defaultZoom`  | `number`                 | `36`          | The first zoom, when you do not keep it              |
| `minZoom`      | `number`                 | `0.2`         | The smallest zoom                                    |
| `maxZoom`      | `number`                 | `120`         | The largest zoom                                     |
| `dir`          | `'ltr'` or `'rtl'`       | The element's | Reading direction                                    |

`timeline`, `scroller`, `zoom`, `zoomable` and `dir` also take a ref or a getter.

## Result {#result}

| Name          | Type                           | What it is                                                           |
| ------------- | ------------------------------ | -------------------------------------------------------------------- |
| `zoom`        | `Ref<number>`                  | Width of a day as it is on the screen now                            |
| `visible`     | `Ref<{ from, to }>`            | The part in view, in days from the start                             |
| `headers`     | `ComputedRef<{ top, bottom }>` | Cells of the header rows, each with `unit`, `start`, `from` and `to` |
| `zoomIn`      | `() => void`                   | Half as large again                                                  |
| `zoomOut`     | `() => void`                   | The way back                                                         |
| `zoomTo`      | `(zoom, { clientX }?) => void` | To any zoom                                                          |
| `fit`         | `(from, to) => void`           | Shows two dates from edge to edge                                    |
| `scrollTo`    | `(date) => void`               | Puts a date in the middle                                            |
| `dateAtPoint` | `(clientX) => date`            | The date under a point of the screen                                 |
| `xOf`         | `(date) => number`             | Pixels from the start of the range to the date                       |

The types are `UseGhostTimelineOptions` and `UseGhostTimelineReturn`.
