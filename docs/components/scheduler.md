# GhostScheduler

`GhostScheduler` is a headless scheduler for timed appointments. It renders
the events your app supplies on a **timeline**, in a **column for each day** or for
each room, in a **row for each person** or room, or in a compact **agenda**, in one time zone your app chooses, and lets people move an event with a
**Reschedule** action that works the same with a keyboard, a pointer, touch,
or a screen reader, or by dragging it. The scheduler never
books anything: it asks your app to make a move, and your app answers with an
outcome after it has saved the move, or with a reason it was not made.

Import `GhostScheduler` from `@ghostvue/vue`. It is headless, so it ships
structure, ARIA and elapsed-time offsets but no visual styles. On a page
themed with `@ghostvue/themes`, import the opt-in recipe
`@ghostvue/themes/recipes/scheduler.css` to get the timeline, the agenda,
every state and the Reschedule editor's layout, as the examples do; otherwise
bring your own CSS through the [styling hooks](#advanced-styling). Event times are `ZonedDateTime` values from
[`@internationalized/date`](https://react-spectrum.adobe.com/internationalized/date/).
Import `parseZonedDateTime`, `toZoned` and the `ZonedDateTime` type from
`@ghostvue/vue`, which re-exports them from the copy of the library it depends on, so
your app does not need to install it or keep a second copy in step. The
scheduler compares instants with `compare()`, which reads a value made by a
different copy of the library as a clock time without its zone or offset. The [advanced section](#advanced-styling)
covers styling, and the full contract is the
[GhostScheduler specification](/specs/scheduler).

<GhostExample id="scheduler/team-calendar" />

Focus the timeline and press `Enter` on **Workshop**, or press its
**Reschedule** button, and change Start time to 11:00 AM. The editor previews
"Ends 12:00 PM. 1 hour." and notes that the move overlaps Design review. As a
**Team calendar** the page accepts the move: the editor closes, focus stays
on Workshop at its new place, and the move is announced. Switch to **Room
booking** and the same move is rejected because Room 4 is taken; the reason
stays in the editor, with your draft, so you can choose another time. Drag
Workshop down to 11:00 AM instead and the same request is made when you let
go.

## Instants and the display zone {#display-zone}

Every time the scheduler handles is an **instant**, a point on the global
timeline. Events may carry any zone: an event stored in UTC and the same
event in `America/Chicago` are equal, because the scheduler compares them
with `compare()`. It converts them to `timeZone` only for layout and text,
and labels that zone above the active view ("Times in Central Time
(America/Chicago).").

Changing `timeZone` changes text and the agenda's local days, never an
instant. On the timeline every event keeps its vertical position, because a
position is the elapsed time from `range.start`. An open editor keeps its
proposal: an untouched draft follows the event's start, and a typed, valid
draft is rewritten in the new zone.

```ts
import { parseZonedDateTime } from '@ghostvue/vue'

const range = {
  start: parseZonedDateTime('2027-06-08T07:00-05:00[America/Chicago]'),
  end: parseZonedDateTime('2027-06-08T18:00-05:00[America/Chicago]'),
}
```

`range` is required and `end` is exclusive, so server and client markup
agree. The scheduler never reads the current time or the viewer's zone; pass
`now` to draw a current-time marker.

## The elapsed axis and clock changes {#elapsed-axis}

The timeline gives every **elapsed** hour the same height. A day when the
clocks go forward is 23 hours tall, a day when they go back is 25, and two
events an hour apart are an hour apart on screen even when their clock
readings are equal. Each clock change in the range is drawn as a marker and
described with the zone label; a repeated hour is labeled twice with its
offsets, "1:00 AM (UTC-5, first)" and "1:00 AM (UTC-6, second)", and a
skipped hour does not appear.

<GhostExample id="scheduler/clock-change-week" />

Switch the display zone: Backup and Search reindex keep their places, one
elapsed hour apart, while their text changes. Rescheduling keeps an event's
elapsed duration. In Chicago on March 14, 2027, a 90-minute event moved to
1:30 AM (UTC-6) ends at 4:00 AM (UTC-5), and every time text for it names both
offsets so its clock span and duration agree.

## Day columns {#days}

`view="days"` draws one column for each local date that `range` touches, with
the headings above them. The days are yours to choose: a day, a work week and a
week are three ranges, and "next week" is another one.

<GhostExample id="scheduler/work-week" />

```ts
// Monday to Friday. Days, not hours: the day of a clock change has 23 or 25.
const start = parseZonedDateTime('2027-03-08T00:00[America/Chicago]')
const range = { start, end: start.add({ days: 5 }) }
```

**One clock for all columns.** Here the height is the time of day, not the elapsed
time: 9:00 AM is at one height in every column. Days with a clock change still
fit, because a column hatches the times that its day does not have:

- Choose **Week** in the example. On Sunday, March 14, the clocks skip 2:00 to
  3:00 AM, so that hour is hatched there. An event across it is drawn an hour taller
  than it lasts. Its text has the true duration.
- In a week with a repeated hour, that hour is on the axis twice, and the days that
  have it once hatch the second.

**Past midnight.** Maintenance runs from Wednesday at 10:00 PM to Thursday at 10:00
AM. It is one event and one row, drawn in both columns. Press either part to focus
the event or to drag all of it. The part in the later day (part `continuation`)
shows `event.title` and not your `event` slot, so nothing is rendered or read twice.

**Times.** An event shows its time without the date that its column names: "9:00 AM to
10:00 AM, 1 hour". Another date stays: "10:00 PM to Thursday, March 11 at 10:00 AM, 12
hours". Screen readers don't get the headings, so for them every time keeps its full date.
The **Time** cell then holds both texts, and `messages.eventTime` shapes both. In a test,
look for the row by its name and not for the text of the cell.

**Dragging.** The column gives the date and the height gives the clock time, so a
move to another day keeps 9:00 AM, also across a clock change. A drop on a
hatched hour takes the closest time that exists. Everything else is as on the
[timeline](#dragging), except that a drag starts in any direction and scrolls at
all four edges. With [`resizable`](#resizable) an end can be dragged into the
next day. A [new span](#start-create) stays in the column where it began.

**Width.** Columns share the width and are at least `8rem` wide; change that with
`--ghost-scheduler-column-min-size`. When they do not fit, the scheduler scrolls
sideways, not the page, and the hour labels stay in view. On a phone, seven days
are easier to read in the [agenda](#agenda).

`scrollToTime` scrolls to the height and to the column. Switching between the views
keeps the selection, the event that has the tab stop, and an open editor.

## Rooms, people and machines {#resources}

**An application that sets `reassignable` must save `resource.proposed`** with the
times in [`requestReschedule`](#request-reschedule). If it answers `accepted` and saves
only the times, the event goes back to its old room.

`resources` gives the timeline one column for each room, person or machine, over the
same time axis. `eventResource` says which one an event belongs to:

```vue
<script setup lang="ts">
const rooms = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B' },
]
const roomOf = (booking: Booking) => booking.room

function requestReschedule({ eventId, proposed, resource }: SchedulerRequest) {
  save(eventId, { ...proposed, room: resource?.proposed })
  return { status: 'accepted' as const }
}
</script>

<template>
  <GhostScheduler
    :resources="rooms"
    :event-resource="roomOf"
    reassignable
    :request-reschedule="requestReschedule"
    :events="bookings"
    :range="range"
    :time-zone="zone"
    aria-label="Room bookings"
  />
</template>
```

<GhostExample id="scheduler/rooms" />

- **Moving to another room.** With `reassignable`, a drag sideways changes the room, and
  the editor gets a **Resource** field, which does the same without a pointer. One request
  has the times and `resource: { original, proposed }`; the two IDs are equal when
  only the time changes. Without `reassignable` a drag keeps the room. Pass a function to
  allow it for some events only.
- **Overlaps.** Events in different rooms do not overlap. In one room they do, side
  by side, unless [`countsAsOverlap`](#counts-as-overlap) says otherwise. Overlaps are
  information, so refuse a double booking in `requestReschedule`, as the example does.
- **Shaded and selected times.** `resourceId` on a shaded interval or on `selectedInterval`
  limits it to one column. Without it, every column shows it. One whose ID is not in
  `resources` is left out.
- **New events.** A span drawn in a column passes the column to
  [`startCreate`](#start-create) as `{ resourceId }`, the second argument.
- **The other views.** Day columns and the agenda have no column for each room. There the
  room is text, and your `event` slot gets it as `resource`. In day columns, events of
  different rooms at one time are side by side but do not count as overlapping, and an
  interval with a `resourceId` is in the text only.
- **The heading of a column** is the `title` of the room. The `resource` slot can show
  more there, such as a photo or the number of seats. It is hidden from screen readers,
  which get the title with each event, so keep controls out of it.
- **Every event needs a room.** One whose ID is not in `resources` is not shown in any view,
  and development builds warn. Add a resource named "Unassigned" for such events. A
  booking of two rooms is two events, which you change together in `requestReschedule`.
- **Changing `resources`.** New titles only change text. Adding, removing or moving a
  resource cancels a drag that is under way.
- **Many rooms.** Columns scroll sideways as [day columns](#days) do. On a phone, use the
  [agenda](#agenda). For more than about ten rooms, or more than one day, give each room
  [a row](#rows).

## A row for each person or room {#rows}

`view="rows"` turns the scheduler on its side: a row for each of your `resources`, and
time from left to right, from the hours of a day to several weeks. Events of
a row that share time are stacked, and the row grows with them, so no event covers
another.

<GhostExample id="scheduler/people" />

The rows are a feature of their own, so an app without them does not load them. Put
`useGhostSchedulerRows()` in `features`, and import their styles after the others:

```vue
<script setup lang="ts">
import { GhostScheduler, useGhostSchedulerRows } from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'
import '@ghostvue/themes/recipes/scheduler-rows.css'

const rows = useGhostSchedulerRows()
const personOf = (shift: Shift) => shift.person
</script>

<template>
  <GhostScheduler
    view="rows"
    :features="[rows]"
    :resources="staff"
    :event-resource="personOf"
    :events="shifts"
    :range="range"
    :time-zone="zone"
    aria-label="Shifts"
  />
</template>
```

`features` is read once, when the scheduler is created. `view="rows"` without the feature
or without `resources` shows the agenda, and development builds warn.

- **Keep the functions out of the template.** An inline
  `:event-resource="(shift) => shift.person"` is a new function on every render, and then
  all events are laid out again. With thousands of events people notice that.
- **Details.** A bar shows the title and the start. Rest the mouse on it, or move the focus
  there, and a panel shows the full times, the overlaps, Reschedule and Select.
- **Moving an event.** [Drag it](#rows-dragging), or use
  [Reschedule](#request-reschedule). Both change the time and, with `reassignable`, the
  person.
- **Shaded and selected times, all-day events and `now`** are as in the other views. An
  interval with a `resourceId` is in that row only. All-day events are banners above
  the rows.
- **On a phone** each heading is a line of its own above its events, and stays in
  view while time scrolls.
- **Print** the [agenda](#agenda) instead. Rows print only what is on the screen.

### Dragging in rows {#rows-dragging}

[Dragging](#dragging), [changing the length](#resizable) and
[drawing a new event](#start-create) work here as on the timeline, with the same props and
the same requests. In rows they have these rules:

- **To the side is time, up and down is the person.** Without `reassignable` an event stays
  in its row. While you drag, its new place is marked with the times as text (part
  `drop-place`), and the other events there make room.
- **Both ends can be dragged** with `resizable`. The start edge changes the start and keeps
  the end. An event narrower than 32 pixels has no edges, and the editor changes its length.
- **Steps follow the zoom.** They are `snapMinutes` while that is at least 4 pixels wide, and
  otherwise 10, 15, 30 or 60 minutes. Zoom in for finer ones, or use the editor, which takes
  any time.
- **Whole days.** Under 160 pixels for a day, an event moves by whole days and keeps its time
  of day, a new one is drawn in whole days, and only events on more than one day have
  edges.
- **Far away.** Hold the event near an edge of the view, and it scrolls in that direction,
  also to rows that are not in the page yet. Rest on a closed group for a moment, and it
  opens.
- **Headings.** Nothing can be dropped or drawn in a row with `acceptsEvents: false`.

### Zoom {#rows-zoom}

`zoom` is the width of a day in pixels. It starts at 960, which is 40 pixels for an hour,
and goes from 24 to 2880. People zoom with `Ctrl` or `Cmd` and the wheel, with two fingers,
and with `Alt` and `+`, `-` or `0`.

Under 160 pixels for a day, hours are too small to see, so each event is drawn over the
whole days that it touches, at least one. A visit of 15 minutes can then still be seen and
pressed in a month.

```ts
const zoom = ref(960)
const rows = useGhostSchedulerRows({ zoom, minZoom: 48 })

// A week from edge to edge.
rows.timeline.fit(monday, monday.add({ weeks: 1 }))
```

Give people buttons for the zooms that you expect, as the example does. `zoomable: false`
turns the wheel, the fingers and the keys off, and your buttons still work.

### Groups {#groups}

A resource with a `parentId` is in the group of that resource, at any depth:

```ts
const staff = [
  { id: 'nurses', title: 'Nurses', acceptsEvents: false },
  { id: 'ada', title: 'Ada Novak', parentId: 'nurses' },
  { id: 'mei', title: 'Mei Tanaka', parentId: 'nurses' },
]
```

- **`acceptsEvents: false`** is for a resource that is only a heading. The editor does not
  offer it, and nothing new can start there, in every view. Without it, a group can have
  events of its own.
- **Closed groups** say what they hide, "12 events in 5 rows", and show a thin line wherever
  a hidden row has an event.
- **Which groups are open** is yours with `expanded`, a ref with their IDs. Otherwise all
  are open at first, or those in `defaultExpanded`.
- **Order.** Rows are in the order of `resources`, each group with its rows after it.
- A `parentId` that is not in `resources`, or that leads back to itself, counts as
  none, and development builds warn. The other views do not read `parentId`.

### Many rows {#many-rows}

Only the rows and events near the visible ones are in the page, so a list of a thousand
people scrolls as one of ten does. `Ctrl+F` of the browser finds only those, so give
people a search of your own, and go to what it finds with `focusEvent(id)` on
the scheduler or `rows.focusResource(id)`.

`onVisibleChange` tells you what is in view, once at first and then whenever scrolling or
zoom has come to rest. Load the events for it, and put them in `events`:

```ts
const rows = useGhostSchedulerRows({
  onVisibleChange: async ({ interval, resourceIds }) => {
    shifts.value = await loadShifts(interval, resourceIds)
  },
})
```

## Holidays, trips and other all-day events {#all-day}

`allDayEvents` shows events that have dates and no times: a holiday, a conference, someone
who is away. Each has an `id`, a `title`, and a `start` and an `end` that are both
included, so an event of one day has the same date twice:

```ts
import { parseDate, type SchedulerAllDayEvent } from '@ghostvue/vue'

// Tuesday to Thursday. Dates, so no time zone moves them.
const allDayEvents: SchedulerAllDayEvent[] = [
  {
    id: 'conference',
    title: 'Conference',
    start: parseDate('2027-06-08'),
    end: parseDate('2027-06-10'),
  },
]
```

<GhostExample id="scheduler/all-day-events" />

- **In [day columns](#days)** each is a banner over its days, in as few lines as fit. One
  that goes on outside `range` has a dashed edge there, as Office move has.
- **On the timeline** they are a list above the hours, with their dates. Choose Tuesday
  in the example.
- **In the [agenda](#agenda)** each is the first item on every date that it touches.
- **They are for reading.** An all-day event cannot be moved, selected or resized, and it
  overlaps nothing. A meeting can be moved onto a holiday unless your
  [`requestReschedule`](#request-reschedule) refuses it, as the example does.
- **Your own link or button.** The `allDayEvent` slot replaces the title in every view, and
  unlike the `event` slot on the timeline it may hold a control, for example a button that
  opens the event. In day columns, focus on a banner out of view scrolls the headings and
  the columns there together.

```vue
<template #allDayEvent="{ event }">
  <button type="button" @click="open(event.id)">{{ event.title }}</button>
</template>
```

An event that has times and lasts for days, such as a night shift or a rental, belongs in
`events`. One whose `end` is before its `start` is left out, and development builds warn.

## A month with a day's agenda {#month}

The scheduler has no month view. [`GhostCalendar`](./calendar.md#custom-day-cells)
already has the month grid, its keys and its focus, and its `cell` slot can show
the first events of each day. Let the chosen day set the scheduler's `range`, and
the agenda below lists that day.

<GhostExample id="scheduler/month-overview" />

- **A day is from local midnight to the next one.** `toZoned(date, timeZone)`
  gives both ends, also on a day with 23 or 25 hours. An event over midnight
  belongs to each day it touches.
- **Give each day its text as a name too.** Pass
  [`cellText`](./calendar.md#cell-text) to the grid with what the day shows, at most two
  titles and "2 more", and keep the shown titles `aria-hidden`. Say the number of events
  of the chosen day in a status text, as the example does.
- **Follow an event that moves to another day.** Set the chosen day and the
  visible month before you answer `accepted`, and focus goes to the event there.
- Events cannot be dragged from one day to another in the calendar. Reschedule in
  the agenda has a date field.

## Business hours and scrolling to a time {#business-hours}

`shadedIntervals` draws spans behind the events, such as the hours an office is
closed, a lunch break or a holiday. Each has a `label` that says what it means:

```ts
import type { SchedulerShadedInterval } from '@ghostvue/vue'

const closed: SchedulerShadedInterval[] = [
  {
    label: 'Desk closed',
    start: parseZonedDateTime('2027-03-12T18:00[America/Chicago]'),
    end: parseZonedDateTime('2027-03-15T08:00[America/Chicago]'),
  },
]
```

<GhostExample id="scheduler/business-hours" />

- **You supply instants, not opening hours.** Work out each closed time in the
  zone the hours belong to, which need not be the display zone. `add` and `set`
  on a `ZonedDateTime` keep the wall clock, so 8 AM stays 8 AM when the clocks
  change on Sunday, March 14. Holidays are more entries in the same list.
- **It is information, not a rule.** Events can still be moved to a shaded
  time. Reject the request in `requestReschedule` when your app does not allow
  it, as the example does.
- **As text.** The labels and times are also a list, named
  `messages.shadedIntervals`. The timeline and day columns hide it visually, because the bands show the
  labels. The [agenda](#agenda) shows one under the heading of each day, above that
  day's events. Replace an entry's text with `messages.shadedInterval`.
- Intervals are clipped to `range` and may overlap. One that does not end after
  its start is left out, with a warning in development.

**Choosing the time zone.** `timeZone` can change at any time, also while the
editor is open, so a [select](/components/select) with a `v-model` is all it
takes. Choose London in the example: the text changes, while the shading, the
calls and the scroll position stay, because they are instants. Monday's
opening then reads 1:00 PM, and Friday's, before the clocks change, 2:00 PM.

**Scrolling.** Call `scrollToTime` on a template ref to put an instant at the
top of the timeline, or its day at the top of the agenda. A page that opens at
8 AM calls it when it mounts:

```ts
import { onMounted, useTemplateRef } from 'vue'

import type { SchedulerExposed } from '@ghostvue/vue'

const scheduler = useTemplateRef<SchedulerExposed>('scheduler')

onMounted(() => {
  scheduler.value?.scrollToTime(
    parseZonedDateTime('2027-03-11T08:00[America/Chicago]'),
  )
})
```

It scrolls the scheduler and never the page, and focus does not move. It
returns `false` when the instant is outside `range`, or while an event is
dragged or a [new one is drawn](#start-create). The scroll is instant unless your CSS sets `scroll-behavior` on the
timeline or agenda. The next `Tab` into the timeline still goes to the event
you were on last, and scrolls to it.

## Dragging on the timeline {#dragging}

Editable events can also be dragged up and down the timeline, and between
[day columns](#days), with a mouse, a pen or touch. Dragging is a shortcut for the same move: when you let go, the
scheduler calls `requestReschedule` once with exactly the request the editor
would make for that start, and your app answers it the same way. The
Reschedule action stays available in both views for keyboard and screen
reader users, for precise times, and for anyone who cannot hold or drag.

- **Starting.** With a mouse or pen, press an event and move it 4 pixels. On
  touch, press and hold it for half a second; a swipe that starts sooner
  scrolls the timeline as usual. A press without movement only focuses the
  event.
- **Preview.** While you drag, the event is drawn at the proposed times, and
  its Time and Overlaps cells say what they would be ("11:00 AM to 12:00 PM,
  1 hour", "Overlaps Design review"), in the display zone and with offsets
  around a clock change. The row carries `data-state="previewing"`. Nothing
  is booked until your app accepts: after you let go the event shows its
  saved times and "Rescheduling…" until the outcome.
- **Snapping.** Starts snap to `snapMinutes` (15 by default) on the wall
  clock of the display zone, so a `+5:45` zone still lands on :00, :15, :30
  and :45, and an event that starts off the grid can be dropped back where it
  was. The move is elapsed time: an event keeps its duration, dragging across
  the spring change from 12:00 AM to 1:30 AM ends at 4:00 AM, and the two
  1:30 AMs of the fall change are two separate drop positions an hour apart.
  A drag stays inside `range`; extend the range to reach other times.
- **Scrolling.** Hold an event near the timeline's top or bottom edge and the
  timeline scrolls; the page never does.
- **Cancelling.** `Escape`, a second finger, switching windows or tabs, or a
  browser interruption ends the drag without a request. `Escape` is only
  claimed while a drag is active, so an enclosing dialog still closes on it
  otherwise.
- **Changes while you drag.** If your app changes the event's times, removes
  it or makes it read-only, the drag ends without a request and the reason is
  announced ("Workshop changed to 10:00 AM to 11:00 AM. Move canceled.").
  A title change or a new order keeps the drag going.
- **Places that are not allowed.** [`checkReschedule`](#check-a-change) can refuse a place
  and say why while you drag.

The [theme recipe](#theme-recipe) sets the hour size for you. Without it,
set `--ghost-scheduler-hour-size` on the timeline or an ancestor; the drag
reads it, in any CSS unit, when it starts, and an unstyled timeline offers no
drag. `PageUp` and `PageDown` measure it the same way at each press, and page
by 48 pixels per hour when it is unset. Events with a drag target get
`touch-action: pan-x pan-y` and `user-select: none` inline, so a long press
opens no text selection or callout; these are behavior, not styling hooks.

## Change an event's length {#resizable}

**An application that turns on `resizable` must save `proposed.end`.** Until
then every request keeps the event's duration, so code that stores only
`proposed.start` would lose the new length without noticing; that is why
`resizable` is off by default.

`resizable` is `true` for every editable event, or a function that answers
for one record, such as `(job) => job.kind !== 'fixed'`. It must be
synchronous and free of side effects. An allowed event gets:

- **A Duration in minutes field** in the editor, after Start time. It opens
  with the event's elapsed whole minutes and accepts the digits 0 to 9. It is
  a length and not an end time, because elapsed minutes always name one
  instant, even on the day the clocks change. The end preview shows the end.
  Leaving the field updates the end preview and the overlap note; `Enter`
  saves. An edited value that is missing, unreadable, 0 or more than 44,640
  (31 days) is refused on Save with `messages.durationUnreadable`. An
  unedited length is the event's exact one, so an event of 30 seconds or 40
  days can still be moved.
- **An end edge** on the timeline (part `end-edge`) when the event could be
  dragged and its end is inside `range`. A press on the edge drags the end; a
  press elsewhere moves the event as before. The end snaps to the same
  wall-clock steps as a move, after the start and not after `range.end`, so
  an event can never become empty or inverted. The start and the lane stay
  where they are. In [rows](#rows-dragging) the start has an edge too. `Escape` cancels and the scheduler announces
  `messages.resizeCanceled` where a move announces `moveCanceled`. The recipe
  hides the edge in a block shorter than 48 pixels, so the body can still be
  pressed; the Duration field does the same with a full-size control.

The start and the length are separate drafts. One you did not edit follows a
colleague's change; one you edited is kept, and the editor asks you to review
it. A request is made when the start or the end differs. After an acceptance
the scheduler announces `messages.resized` ("Workshop is now 9:00 AM to
10:30 AM, 1 hour 30 minutes.") when the start was kept, and `moved`
otherwise. A rejection, a pending request and a late outcome work as for a
move.

Lengths are elapsed time. On March 14, 2027 in Chicago a job from 12:00 AM to
1:30 AM made one hour longer ends at 3:30 AM (UTC-5), because the clocks skip
2:00 AM to 3:00 AM; on November 7 a 120-minute job from the first 12:30 AM
ends at the second 1:30 AM, with no question asked.

<GhostExample id="scheduler/resize-events" />

## Create an event from the timeline {#start-create}

**An application that passes `startCreate` must also have a control that opens
the same form,** such as a New appointment button, with fields for the date,
the start and the length, in every view. Drawing needs a pointer. Only
[rows](#rows) have keys for it, `Insert` or `Ctrl` and `Enter`; the other views have no
keyboard or screen reader path.

`startCreate` lets people draw a time span on any part of the timeline without
an event. The scheduler creates nothing: it calls your function once with the
span, a `SchedulerInterval` in the display zone, and forgets it. A span drawn in a
[resource column](#resources) comes with `{ resourceId }` as the second argument.

<GhostExample id="scheduler/new-appointment" />

The usual steps, as in the example:

1. In `startCreate`, open your own form with those times and move focus into
   it. A dialog does that for you.
2. While the form is open, pass its times as `selectedInterval`, so the span
   stays visible. Clear it when the form closes; a canceled form then leaves
   nothing behind.
3. Check the times on Save, with the same rules as in `requestReschedule`.
   Keep the form open with the reason when the time is taken, so another time
   can be entered.
4. Add the event to `events`, wait for `nextTick()` and call
   `focusEvent(id)`, so focus lands on the new event.
5. When a server decides, pass your request to the form's
   [`waitUntil`](./form.md#async-checks-and-server-errors), so a second press on
   Save does not book twice. If it fails, show why with `setFormErrors` and
   keep the form open.

- **Starting.** Press and move 4 pixels up or down, or press and hold for half
  a second on touch. A click or tap does nothing and a swipe scrolls, so
  nobody creates an event by missing one. A press on an event moves that event
  as before.
- **The span** snaps outward to `snapMinutes`: from 3:05 PM to 3:50 PM gives
  3:00 PM to 4:00 PM. It stays inside `range` and is never empty. On a day
  when the clocks change it is elapsed time, like the rest of the timeline.
- **Shaded times can be drawn on.** Refuse them in your form if your app does
  not allow them.
- **Preview.** The span is drawn with its times as text (part
  `draft-interval`), and is removed when you let go.
- **Canceling.** What cancels a [drag](#dragging) also cancels drawing, and so
  does a change of `range`, `timeZone` or `view`. Your function is then not
  called.
- While a span is drawn, `openReschedule`, `focusEvent` and `scrollToTime`
  return `false`. Nothing can be drawn while the editor is open.

As with dragging, the timeline needs an hour size, which the
[theme recipe](#theme-recipe) sets. While `startCreate` is passed, the whole
timeline gets the inline `touch-action` and `user-select` that a draggable event
has.

## Repeated and skipped typed times {#typed-times}

The editor's Start time is a text field. The default parser reads English
times such as `9:30 AM`, `9 pm`, `09:30` and `21:30`. Time text follows the
`locale`'s hour cycle: a 24-hour locale such as `en-GB` pads the hour
("09:30", "00:00"), prefills Start time as `09:30` and hints "For example,
09:30 or 21:30.", while `en-US` writes "9:30 AM". When you type a date and
time:

- A time that occurs **twice**, such as 1:30 AM on November 7, 2027 in
  Chicago, shows a required "Which 1:30 AM?" choice. Nothing is preselected,
  except the event's own unchanged start.
- A time that **does not occur**, such as 2:30 AM on March 14, 2027, is
  explained as soon as Start time loses focus: "2:30 AM does not occur on
  Sunday, March 14 in Central Time. Clocks go forward from 2:00 AM to 3:00
  AM." The text you typed is kept until you change it; nothing is adjusted
  for you.

Until you edit a field, the draft stands for the event's exact start, so Save
without changes closes the editor and requests nothing, even for a start
with seconds. For another language, supply `parseTime` and `formatTime`
together, so the time the editor writes can always be read back.

## Wire `requestReschedule` to a save {#request-reschedule}

`requestReschedule` is called once per confirmed, changed move. Both
intervals are in the display zone, and `proposed` always has the
`original` elapsed duration, unless [`resizable`](#resizable) allows the
event to change it; save `proposed.end` as well when you turn it on. Apply the move to `events` before or in the same
tick as answering `accepted`; the scheduler then reads the event's times from
`events` and announces those.

```ts
async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  const saved = await api.moveMeeting(request.eventId, request.proposed)
  if (!saved.ok) return { status: 'rejected', message: saved.reason }
  meetings.value = meetings.value.map((meeting) =>
    meeting.id === request.eventId ? { ...meeting, ...saved.times } : meeting,
  )
  return { status: 'accepted' }
}
```

While a request is outstanding the event shows "Rescheduling…", the editor's
fields are disabled and its secondary button reads **Close**. Closing it
keeps the request outstanding; a later rejection is announced and shown on
the event until its next request. A throw, a rejected promise or a value
that is not an outcome is treated as a rejection with
`messages.requestFailed`. An app that updates its records optimistically
restores them before or in the same tick as rejecting; the scheduler never
announces those changes.

When your app asks something first, such as "This one or all?", the answer can
also be "never mind". Return `{ status: 'canceled' }` for that. An open editor
goes back to editing with its draft, a dragged event shows its saved times again,
and nothing is shown as an error or announced. Records that you updated early
have to be restored first, as for a rejection.

## Say why an event can't go there {#check-a-change}

`checkReschedule` refuses a change before it is requested. Return a sentence for people, or
`undefined` to allow the change:

```ts
function checkReschedule(
  { proposed, resource }: SchedulerRequest,
  shift: Shift,
): string | undefined {
  const person = resource?.proposed ?? shift.person
  return isAway(person, proposed)
    ? `${nameOf(person)} is away at that time.`
    : undefined
}
```

- **While dragging** it is called once for each new place. A refused place shows the
  sentence and has `data-refused`. Letting go there requests nothing, puts the event
  back and announces the sentence.
- **In the editor** Save shows it like a rejection and requests nothing.
- **Keep it quick and synchronous.** It gets the request and your record, and has no side
  effects. An empty string counts as `undefined`, and development builds warn.
- **It is a help and not a guard.** Decide in `requestReschedule` as before, also because
  your data can change in between. It is not asked about events that are there already, about a
  new event, which `startCreate` decides, or about
  [`request`](#request-method) from your code.
- **Times that are closed for everybody** are better also in
  [`shadedIntervals`](#business-hours), which people see before they drag.

In [your own editor](#own-editor), `check(id, change)` of
[`useGhostScheduler()`](#use-ghost-scheduler) gives the same answer. The
[clinic](#rows) above refuses to move a nurse's work to a doctor.

## Weekly appointments {#weekly-appointments}

The scheduler knows events, not rules. Make one event for each week, with an ID
that stays the same when the times change, such as the ID of the series and the
number of the week.

<GhostExample id="scheduler/weekly-series" />

Move the Weekly sync, and the example's own dialog asks which weeks to change.
`requestReschedule` waits for it:

```ts
async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  const scope = await askScope(request) // 'one', 'following', 'all' or undefined
  if (!scope) return { status: 'canceled' }
  await saveSeries(request, scope)
  return { status: 'accepted' }
}
```

When the dialog closes, focus goes back to Save in the editor, or to the event
after a drag. After an acceptance it goes to the event.

`start.add({ weeks: n })` keeps the local time when the clocks change: 9:00 AM
stays 9:00 AM. Two things go wrong easily:

- **Add to the first date, never to the previous one.** A monthly appointment from
  January 31 is on February 28, and from there every month gets the 28th.
- **A time that the clocks skip moves on.** 2:30 AM is 3:30 AM on the day the clocks go
  forward. Only that day may change, which is another reason to start from the
  first date.

Rules with exceptions and end dates ([RFC
5545](https://datatracker.ietf.org/doc/html/rfc5545)) belong on your server.
Invitations and reminders need the same answer as the calendar, so let the server
send the occurrences in `range`.

## Starts outside the times shown {#outside-range}

A draft keeps its date when only Start time changes, so on a range that
crosses midnight a new time can land a day off. The editor says so: while the
draft starts outside `range`, a note under the fields names its date and time.

<GhostExample id="scheduler/overnight-shift" />

Open **Batch run**, which starts at 1:15 AM on June 9, and change only Start
time to 10:15 PM. The date is still June 9, so the note reads "Starts
Wednesday, June 9 at 10:15 PM, outside the times shown." Set Date to
2027-06-08 to move it to the evening before; the note goes away.

The note never blocks. Save sends the same request as for any other start,
because a move to next week is as valid as a move to 10:15 PM, and `Enter` in
a field commits and saves before anyone has read the note. The app decides:
reject a start it does not allow, or extend `range` so the moved event stays
in view.

```ts
async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  const { start, end } = request.proposed
  if (start.compare(shift.end) >= 0) {
    return { status: 'rejected', message: 'The shift ends at 6:00 AM.' }
  }
  await api.moveJob(request.eventId, request.proposed)
  jobs.value = jobs.value.map((job) =>
    job.id === request.eventId ? { ...job, start, end } : job,
  )
  // Show an earlier start instead of letting the job leave the view.
  if (start.compare(range.value.start) < 0) {
    range.value = { ...range.value, start }
  }
  return { status: 'accepted' }
}
```

An accepted move that leaves the range is announced as "Batch run moved. It
is no longer shown." Replace the note's text with
`messages.draftOutsideRange`, which receives the proposed interval and the
scheduler's format helpers.

## Why the scheduler proposes and the app books {#requests}

The application owns availability, overlap rules, persistence and the
authoritative times. The scheduler reads `events` by reference and never
sorts, filters, clones or mutates them. That is why the same scheduler can
serve a team calendar that allows double booking and a room booking that
does not: only `requestReschedule` differs. When another person changes an
event while its editor is open, an untouched draft follows the new time and
an edited draft is kept with a note to review it, so Save never silently
reverts someone else's change.

A server can find the same overlaps before it saves, with
[`@ghostvue/core/scheduler`](../tooling/core.md#scheduler).

## Overlaps and lanes {#overlaps}

Two events overlap when each starts before the other ends; `end` is
exclusive, so back-to-back events do not. Overlapping events are placed side
by side: each takes the lowest free lane in its group, and the events of a
group share the column's width. Every row describes what
it overlaps ("Overlaps Standup"), and the editor notes overlaps for the
draft. Overlaps are information; the scheduler never blocks or styles them as
conflicts.

<GhostExample id="scheduler/read-only-day" />

### Choose which events overlap {#counts-as-overlap}

Events that share time are not always in conflict. For rooms, people or machines, use
[`resources`](#resources): it keeps them apart in columns. `countsAsOverlap` is for every
other rule, for example a tentative booking that does not conflict with a confirmed one.
The scheduler still finds the pairs whose times intersect, and asks about each
of them; return `false` when a pair does not count. With `resources`, it asks only about
pairs in one resource.

```ts
// Defined once, outside the template.
const bothConfirmed = (a: Booking, b: Booking) => a.confirmed && b.confirmed
```

The answers decide the lanes and every overlap text: the Overlaps cell, the
agenda line, the editor's note, the drag preview and the announcement after a
move. The function must be pure and give the same answer for `(a, b)` and
`(b, a)`, on the server too. Decide from fields other than the times: during a
move the scheduler passes the event with its current times, not the proposed
ones. A new function on every render, such as an inline arrow function in the
template, lays out every event again each time.

> [!WARNING]
> Events that share time but do not count as overlapping can get the same lane,
> and the timeline then draws one over the other. Place them apart with your own
> CSS, as this example does. A covered event stays reachable with the keyboard
> and a screen reader, but not with a pointer or touch.

<GhostExample id="scheduler/two-resources" />

This example shares one column between two telescopes, in time order and without
headings. `eventAttrs` puts `data-telescope` on each event, and the CSS gives
each telescope half of the column. Inside its half, an event takes its
place from `--ghost-scheduler-lane` and `--ghost-scheduler-lanes`. See
[Mark events for your CSS](#event-attrs) for the attributes. Name what sets the events
apart in their `title`, and do not rely on color alone: attributes and classes are not
read by a screen reader, and overlap text uses titles.

## Selection {#selection}

Bind `v-model:selectedEvents` to make events selectable. `Space` on a
timeline row and the **Select** toggle in either view add or remove only that
event's ID (`selectionMode="multiple"`), or select it and clear it again
(`single`). To start with a selection and let the scheduler keep it, pass
`defaultSelectedEvents` instead, also as an empty array; it still emits
`update:selectedEvents`. With neither prop, events have no selection state.
Arrow keys never change selection, and the scheduler never drops
an ID because its event is hidden, outside `range`, or absent; remove it
yourself after you confirm a deletion. `selectedInterval` draws an app-owned
time span and is described with the zone label.

## Choosing the agenda for narrow containers {#agenda}

`view` is yours: the scheduler never switches views itself. The agenda lists
each local date of the range under a heading, with native buttons in the
normal Tab order and no gestures, so it suits phones and screen readers.
Times under a heading leave out the date it names ("9:00 AM to 10:00 AM, 1
hour"); only a start or end on another date carries its date.
[Shaded times](#business-hours) come first under each day that they meet, in the same
form, and one over several days is under each of them. Switch on
your container's width, for example:

```ts
const view = computed(() => (width.value < 480 ? 'agenda' : 'days'))
```

An open editor stays open across a view change, and focus returns to the
event in the view that is current when it closes.

## Keyboard {#keyboard}

The timeline is one Tab stop with a roving focus on its rows, and so are all columns
together.

| Key                        | Timeline                                                                                                                                                  |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp`    | Next or previous event in time order, or one column after the other with [resources](#resources). No wrap.                                                |
| `ArrowRight` / `ArrowLeft` | [Day](#days) and [resource](#resources) columns: the event at the nearest time in the next or previous column that has events. They swap in RTL. No wrap. |
| `Home` / `End`             | First or last event, also with `Ctrl`.                                                                                                                    |
| `PageDown` / `PageUp`      | The event at least one visible timeline height of time later or earlier.                                                                                  |
| `Enter` / `F2`             | Opens Reschedule on an editable event.                                                                                                                    |
| `Space`                    | Toggles selection, when events can be selected.                                                                                                           |
| `Tab`                      | Leaves the timeline; returning focuses the last event you were on.                                                                                        |
| `Escape`                   | Cancels a drag or a span being drawn. Otherwise not handled.                                                                                              |

[Rows](#rows) are one Tab stop too. There a heading can have the focus as well as an event:

| Key                                   | On a heading                                               | On an event                                                                       |
| ------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `ArrowRight`                          | Opens a closed group, otherwise the first event of the row | The next event of the row                                                         |
| `ArrowLeft`                           | Closes an open group, otherwise the heading of its group   | The previous event, or the heading                                                |
| `ArrowDown` / `ArrowUp`               | The heading of the next or previous row                    | The event there that starts nearest in time, or the heading when the row has none |
| `Home` / `End`                        | `End`: the last event of the row                           | The heading, or the last event                                                    |
| `Ctrl+Home` / `Ctrl+End`              | The first or last row                                      | The same, at the nearest time                                                     |
| `PageDown` / `PageUp`                 | As many rows as are in view                                | The same, at the nearest time                                                     |
| `Enter` / `F2`                        | Opens or closes a group                                    | Opens Reschedule on an editable event                                             |
| `Space`                               | —                                                          | Toggles selection, when events can be selected                                    |
| `Insert`, or `Ctrl` / `Cmd` + `Enter` | [`startCreate`](#start-create) for the middle of the view  | `startCreate` for the time after the event                                        |
| `Alt` + `+` / `-` / `0`               | Zooms in, out, or to the whole range                       | The same, and the event stays where it is                                         |
| `Escape`                              | Cancels a drag or a new event being drawn                  | The same, and otherwise hides the details panel                                   |

`ArrowRight` and `ArrowLeft` swap in RTL. A run of up and down remembers the time where it
began, so it goes through rows without events and comes out near the same time.

In the agenda every Reschedule and Select button is in the normal Tab order.
In the editor, `Enter` in Start time, in Duration in minutes, in the date
text, or in the occurrence choice saves; `Escape` closes an open calendar first and then cancels the
editor, or closes it while a request is outstanding.

## Accessibility {#accessibility}

- The timeline is a named `grid` with a visually hidden Event, Time and
  Overlaps header; each event row reads its title and times, and is
  described by its overlaps, pending text or rejection reason. Name the
  scheduler with `aria-label` or `aria-labelledby`; it goes to the timeline
  grid or the agenda region, both described by the zone label.
- The axis is `aria-hidden`; every fact it shows is also in text.
- Day columns are the same grid, with one row for each event in time order and
  not a cell for each hour. The headings are `aria-hidden`, because each
  event's time text has its date when `range` covers more than one day.
- With [`resources`](#resources) the grid has a Resource column after Time, visually
  hidden where the headings show it, and each row's description names the resource. The
  rows are ordered room by room, so a screen reader user hears one room's day from start
  to end. The editor's Resource field is a native `select`.
- [Rows](#rows) are a `treegrid`, or a `grid` without groups. Each row is a person or a
  room: first its heading, then a cell for each event in time order, so a screen reader user
  can walk through one person's day, and also reach a person who has none. An event says
  its title, its times and its overlaps, and is described by its row.
- [All-day events](#all-day) are a list named "All-day events" before the grid, because a grid
  can hold only rows. Each item's text has its dates, visually hidden where a banner
  shows them. In the agenda there is no separate list, and each is an item of its dates.
- Reschedule is a native button named "Reschedule Workshop". On the timeline
  it is reached with `Enter` or `F2` on the row, so the row stays the single
  Tab stop. Dragging is never the only way to move an event, and an
  edge is never the only way to change its length: the edges are pointer
  targets that are `aria-hidden` and not focusable, and the editor's Start time and
  Duration fields are the keyboard and screen reader path. For
  [creating events](#start-create) your app supplies that path.
- Where [`checkReschedule`](#check-a-change) refuses a dragged event, the sentence is text,
  and a drop there announces it. In the editor it is an alert, as a rejection is.
- Starting a drag focuses the event's row, and the row's name reads the
  proposed times while it is dragged. A drop is announced only by its
  outcome; a drag ended by a change in your data is announced with the
  reason.
- Outcomes are announced once through a polite status element, through the
  editor's own one while it is open. Field errors announce themselves.
- When you leave a field with a draft that starts [outside the times
  shown](#outside-range), the note is announced once, politely, and stays in
  Save's description. The fields are not marked invalid.
- Focus stays on an event by ID through reorders and time changes. When the
  focused event leaves, focus moves to the next event, then the previous,
  then the empty timeline or the day.

## Time-zone data and hydration {#hydration}

Server markup depends only on the props, never on the server's own zone:
layout uses elapsed time and text uses `Intl` with the explicit `locale` and
`timeZone`. The server and the browser must still share zone rules for the
dates you show. When a zone's rules differ between the server's and the
browser's time-zone data, for example right after a government changes its
clocks, hydration can mismatch; keep Node and browsers current, or render
the scheduler on the client only for such dates. No editor, preview or
announcement renders on the server.

## Arrange the parts yourself {#parts}

`GhostScheduler` is a ready-made arrangement of the root, the three views `timeline`, `days`
and `agenda`, and the editor. Use the parts when your app needs its own layout, its own
editor, or only one view:

| Part                     | What it is                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `GhostSchedulerRoot`     | Has all props of `GhostScheduler` except `view`, its events and its methods, and shows the zone text |
| `GhostSchedulerTimeline` | The view `timeline`, with the slots `event`, `resource`, `allDayEvent` and `empty`                   |
| `GhostSchedulerDays`     | The view `days`, with the slots `event`, `allDayEvent` and `empty`                                   |
| `GhostSchedulerAgenda`   | The view `agenda`, with the slots `event`, `emptyDay`, `allDayEvent` and `empty`                     |
| `GhostSchedulerRows`     | The view `rows`, with the slots of the timeline. It needs its [feature](#rows) in the root           |
| `GhostSchedulerEditor`   | The editor that Reschedule and `Enter` open                                                          |

```vue
<GhostSchedulerRoot
  aria-label="Bookings"
  :events="bookings"
  :range="range"
  :time-zone="zone"
  :request-reschedule="requestReschedule"
>
  <MyToolbar />
  <GhostSchedulerDays />
  <GhostSchedulerEditor />
</GhostSchedulerRoot>
```

Put them anywhere inside the root, in elements of your own too, with your own
components beside them. Choose **List** below: the page shows another view with
`v-if`, and the panel, the editor and the events stay.

<GhostExample id="scheduler/own-layout" />

- **One view at a time.** Of two views in one root, only the first shows, and
  development builds warn. Two views at once need two roots.
- **Names and attributes.** `aria-label`, `aria-labelledby` and other attributes of
  the root go to its view, as they do with `GhostScheduler`. `class` and
  `style` stay on the root.
- **The type of your records.** A view cannot see the type of `events`. Name it
  once for its slots: `const ShiftList = GhostSchedulerAgenda<Shift>`, then use
  `<ShiftList>` in the template.
- **`data-view`** on the root names the view inside. HTML from a server has it only
  if you set it on the root yourself, which matters if your CSS selects by it.

### Only one view {#one-view}

`GhostScheduler` brings all three views and the editor to the page. The root with
the agenda is about a quarter of that, and the others are not loaded:

<GhostExample id="scheduler/only-agenda" />

Leave out `requestReschedule`, as here, and nothing can be moved. With it, add
`GhostSchedulerEditor` or [an editor of your own](#own-editor).

### Your own editor {#own-editor}

Leave out `GhostSchedulerEditor` and show your own form while `editing` has an ID.
`Enter`, Reschedule and `openReschedule` set it. Move **Vaccine, Mei** below to
11:30 AM to see a refusal, then choose another time:

<GhostExample id="scheduler/own-editor" />

[`useGhostScheduler()`](#use-ghost-scheduler) gives `editing`, and everything else
that an editor needs:

```vue
<!-- BookingEditor.vue, inside GhostSchedulerRoot -->
<script setup lang="ts">
import { useGhostScheduler, type ZonedDateTime } from '@ghostvue/vue'

const { closeEditor, editing, request } = useGhostScheduler()

async function move(start: ZonedDateTime) {
  const id = editing.value
  if (id === null) return
  const outcome = await request(id, { start })
  if (outcome.status === 'accepted') closeEditor()
}
</script>
```

- **`request`** calls `requestReschedule` by the same rules as a drag, and gives the
  outcome back. Your form stays open until you call `closeEditor`, which gives the
  focus back to the event. It does not ask [`checkReschedule`](#check-a-change): call
  `check` first and show its sentence.
- **Messages.** The scheduler announces each outcome. A modal dialog keeps screen readers
  away from the rest of the page, so show a refusal inside it in an
  element that is announced, as the example does.
- **Without any editor,** Reschedule would do nothing. Development builds warn when
  nothing reads `editing`.

### `useGhostScheduler()` {#use-ghost-scheduler}

Call it in a component inside `GhostSchedulerRoot`, not in the component that has
the root in its template. Pass the type of your records for `events`:
`useGhostScheduler<Booking>()`.

| Member                | What it is                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `events`              | The events that are shown, in time order                                                          |
| `editing`             | The ID of the event whose editor should be open, or `null`                                        |
| `openReschedule(id)`  | Opens the editor for an event. `false` when it cannot, for example because the event is read-only |
| `closeEditor()`       | Ends editing and gives the focus back to the event                                                |
| `request(id, change)` | Asks for a [change](#request-method) and resolves with the outcome                                |
| `check(id, change)`   | The sentence of [`checkReschedule`](#check-a-change) for a change, or `undefined`                 |
| `isPending(id)`       | Whether a request for the event is not answered yet                                               |
| `focusEvent(id)`      | Moves the focus to an event and scrolls to it. `false` when it cannot                             |
| `announce(message)`   | Reads a polite message through the scheduler's status element                                     |
| `format`              | Writes times and dates in the scheduler's zone and language, for example `format.interval(event)` |

### Change an event from your code {#request-method}

A button, a menu or a shortcut of your app can ask for a change with `request`. It is on
a template ref of `GhostScheduler` and `GhostSchedulerRoot`, and in
`useGhostScheduler()`. What you leave out stays as it is, so a new `start`
alone keeps the length:

```ts
const scheduler = useTemplateRef('scheduler')

function oneDayLater(event: SchedulerEvent) {
  void scheduler.value?.request(event.id, {
    start: event.start.add({ days: 1 }),
  })
}
```

It makes the same request as a drag or the editor, and the outcome is announced. An event
that is gone, read-only or still waiting for an answer, and a change that
`resizable` or `reassignable` does not allow, resolve with `{ status: 'canceled' }`, and
`requestReschedule` is not called.

## Advanced: styling {#advanced-styling}

### Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` import the scheduler recipe once, next to
their palette and the shared base (or `default.css`), and put the scheduler
inside a theme scope: `.ghost-theme` on the app, or a `.ghost-themed-scope`
wrapper as in the examples above.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/scheduler.css'
```

The scheduler recipe styles only the scheduler and lays out its editor's
fields. The Reschedule and Select buttons, the editor dialog and its date
picker, field, input, radio group and alerts are themed by their own recipes,
which `default.css` already includes. The scheduler recipe only turns each
event's Reschedule and Select, and the editor's Cancel and Close, into neutral outline
buttons, through the button recipe's `--ghost-button-*` input properties, so your own value for
them wins and the editor's Save stays solid. With a palette plus `base.css`
instead, import those recipes too:

```ts
// main.ts
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/base.css'
import '@ghostvue/themes/recipes/button.css'
import '@ghostvue/themes/recipes/dialog.css'
import '@ghostvue/themes/recipes/field.css'
import '@ghostvue/themes/recipes/input.css'
import '@ghostvue/themes/recipes/date-picker.css'
import '@ghostvue/themes/recipes/calendar.css'
import '@ghostvue/themes/recipes/radio-group.css'
import '@ghostvue/themes/recipes/inline-alert.css'
import '@ghostvue/themes/recipes/scheduler.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it, so a scheduler you already style keeps its look
until you add the import. Outside a theme scope it does nothing.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Look.** Colors come from semantic tokens, so light and dark modes and
  every palette apply. Spacing, radii and the hour size follow the density
  (`data-ghost-density`): an hour is 48 pixels at `comfortable`, smaller at
  `compact` and larger at `spacious`.
- **Geometry.** The recipe sets `--ghost-scheduler-hour-size` on the
  scheduler root, so drags and `PageUp`/`PageDown` work without consumer
  CSS. Your rule on the root or the timeline wins, even a single class
  selector; a value set on an ancestor above the root no longer applies once
  the recipe is imported, so set it on the scheduler itself. Set
  `--ghost-scheduler-gutter` (default `6.5rem`) on the scheduler or any
  ancestor to change the width of the hour-label column; the recipe only
  reads it. `--ghost-scheduler-column-min-size` (default `8rem`) is the least width
  of a [day](#days) or [resource](#resources) column, and works the same way. The timeline scrolls inside a
  `24rem` maximum block size, which a `max-block-size` rule of yours on
  `[data-part='timeline']` replaces.
- **States.** Focus, selection, pending and rejected moves, the event being
  dragged, events and banners clipped by `range`, repeated hours, clock changes in both
  directions, day starts, the now marker, the selected interval, a span
  being drawn (a dashed outline) and shaded times (a hatch) each have a
  treatment that does not rely on color alone, including under forced colors. Overlapping events sit side by side in lanes.
- **Events.** Each one is a soft bar with a strong edge at its start and text in the
  color of the page. Both come from `--ghost-scheduler-event-color`, which you can set
  [for each event](#event-attrs).
- **Short and narrow events.** An event under 4.5rem high or 7rem wide has only its
  title in the block. The Time and Overlaps cells stay there for screen readers, and
  show, with its buttons, as a panel attached to the block while the row has focus, is
  dragged, is pending or shows a rejection. In a narrow event the title takes as many
  lines as fit. In one of 15 minutes it is smaller, and a label above the block shows
  it in full size while the event has focus, and always when printed. A taller event whose details wrap past its end shows them running past the block while the row has focus.
  Until then, in a lane under 20rem, a long time ends after a whole line, early
  enough for a button below it if two lines are left. Under a title of one
  line, a button that does not fit whole is left out, and so is the Overlaps cell of an event with a pending or rejected
  move in a lane under 20rem. No event is stretched beyond its duration.
- **Built-in controls.** Reschedule, Select, Save and Cancel and the editor
  dialog use their own recipes, so the scheduler recipe does not restyle
  them; it puts the date input and its calendar button on one row and gives
  the rejection reason the danger tone and the overlap note the info tone.
  The editor is themed when the theme host is on `<html>` or `<body>`, or
  when `portalTo` names an element inside a theme scope.
- **Print.** Under `@media print` the timeline and agenda stop scrolling, so
  every hour and day prints, event fills print without the reader enabling
  background graphics, the Reschedule and Select buttons are hidden, and an
  event too short for a full line prints its title as a label above the block.
  Long ranges print best as the agenda, which flows in normal layout; the
  absolutely positioned timeline breaks across pages wherever the browser
  cuts it.
- **Motion.** When your data changes, after a request or for any other reason, events
  and rows glide to their new place, and a change on the way goes on from where they
  are. Another view or `range` cross-fades. A dragged event follows the pointer. The
  times come from the [motion tokens](../themes/default.md#accessibility-and-motion). With reduced motion
  in the system, or without the recipe, everything is in its place at once. What left
  the page fades out as a copy with `data-ghost-leaving`, which screen readers and the
  keyboard do not reach. In browser tests, emulate reduced motion, so that a selector
  never finds such a copy.
- **Overrides.** Every rule is in the `ghostvue-theme` layer with zero
  specificity, so any rule of yours wins.

### Styles for the parts {#part-styles}

`scheduler.css` has the look of everything in `GhostScheduler`. With
[parts](#parts), you can load less: `scheduler-base.css`, and the recipe of your view.

| Recipe                   | For                                               |
| ------------------------ | ------------------------------------------------- |
| `scheduler-base.css`     | The root, events and their details, the editor    |
| `scheduler-timeline.css` | `GhostSchedulerTimeline` and `GhostSchedulerDays` |
| `scheduler-agenda.css`   | `GhostSchedulerAgenda`                            |
| `scheduler-rows.css`     | `GhostSchedulerRows`, or `view="rows"`            |

```ts
import '@ghostvue/themes/recipes/scheduler-base.css'
import '@ghostvue/themes/recipes/scheduler-agenda.css'
```

`scheduler-rows.css` is not in `scheduler.css`, because not every app shows rows. With
`view="rows"` import it yourself, also where a [resolver or the Nuxt module](../auto-imports.md)
adds the styles of `GhostScheduler` for you: they go by the component and do not see its props.

The root is a grid with one column, and its children are the zone text, then what you put
inside. Give it other columns with a `class` of your own, as the
[booking desk](#parts) does.

### Mark events for your CSS {#event-attrs}

`eventAttrs` returns a `class` and `data-*` attributes for an event. They go
on the event's root element, `[data-part='row']` in the timeline and in day columns,
`[data-part='event-cell']` in [rows](#rows) and
`[data-part='item']` in the agenda, so CSS can style by a field of your
records:

```vue
<GhostScheduler
  :event-attrs="(event) => ({ 'data-telescope': event.telescope })"
/>
```

```css
[data-telescope='north'] > [data-part='event'],
[data-telescope='north'][data-part='item'] {
  --ghost-scheduler-event-color: var(--my-north-color);
}
```

The [recipe](#theme-recipe) makes the fill and the edge of the event from that color, in
light and dark, and its text stays readable on any color. Say the same in words as well,
in the title for example, because not everyone sees the difference between two colors. In
your own CSS, use the property as you like.

A string or number is written as text, `true` as an empty attribute, and
`false`, `null` and `undefined` leave the attribute out. The function runs for
each shown event on every render, on the server too, so keep it pure.

Only `class` and your own `data-*` names are accepted. Everything else is
dropped with a warning in development: `style`, `id`, `role`, `aria-*`,
listeners, and the names the scheduler uses, which are the `data-*` attributes
in the table [below](#own-css) and every name that starts with `data-ghost-`
or `data-scheduler-`. TypeScript does not report an extra name in an inline
function's return value, so look for the warning. For a color per event, map
your colors to a fixed set of classes or values. Choose names of your own,
such as `data-telescope`, so that a later release cannot take them.

### Your own CSS {#own-css}

For apps without `@ghostvue/themes`, or teams that bring their own design
system. The scheduler draws nothing
itself: positions are custom properties in elapsed minutes from
`range.start`, which your stylesheet multiplies by an hour size, so markup
never contains measured pixels.

```css
.my-schedule [data-part='timeline'] {
  --ghost-scheduler-hour-size: 48px;
  max-block-size: 24rem;
  overflow-y: auto;
  position: relative;
}

.my-schedule [data-part='axis'] {
  block-size: calc(
    var(--ghost-scheduler-range-minutes) * var(--ghost-scheduler-hour-size) / 60
  );
}

.my-schedule [data-part='row'][data-event-id] {
  position: absolute;
  top: calc(
    var(--ghost-scheduler-offset) * var(--ghost-scheduler-hour-size) / 60
  );
  block-size: calc(
    var(--ghost-scheduler-length) * var(--ghost-scheduler-hour-size) / 60
  );
  inline-size: calc(100% / var(--ghost-scheduler-lanes));
  inset-inline-start: calc(
    100% * var(--ghost-scheduler-lane) / var(--ghost-scheduler-lanes)
  );
}
```

[Day](#days) and [resource](#resources) columns need more of your own CSS than the
timeline. In day columns the same properties hold minutes on the shared clock axis. In
both, `--ghost-scheduler-column` on headings, rows, continuations and markers says which column they are in, of
`--ghost-scheduler-columns` on the head and the timeline:

```css
.my-schedule {
  --column-size: 10rem;
}

.my-schedule [data-part='head'] {
  display: flex;
  overflow: hidden; /* The scheduler scrolls it with the timeline. */
  padding-inline-start: var(--gutter);
}

.my-schedule [data-part='column-heading'] {
  flex: none;
  inline-size: var(--column-size);
}

/* The timeline that follows the headings has columns. */
.my-schedule
  [data-part='head']
  + [data-part='timeline']
  :is([data-part='row'][data-event-id], [data-part='continuation']) {
  inline-size: calc(var(--column-size) / var(--ghost-scheduler-lanes));
  inset-inline-start: calc(
    var(--gutter) + var(--column-size) *
      (
        var(--ghost-scheduler-column) + var(--ghost-scheduler-lane) /
          var(--ghost-scheduler-lanes)
      )
  );
}
```

Give `missing-time`, the other markers and `continuation` the position rules of the
row, and let the timeline scroll sideways.

[All-day events](#all-day) in day columns are the list `all-day-list`, last in the head. Each
`all-day-event` starts at its `--ghost-scheduler-column` and is
`--ghost-scheduler-column-span` columns wide, so a grid with the columns of the headings
places them and packs them into lines:

```css
.my-schedule [data-part='head'] {
  display: grid;
  grid-template-columns: repeat(
    var(--ghost-scheduler-columns),
    var(--column-size)
  );
}

.my-schedule [data-part='head'] [data-part='all-day-list'] {
  display: grid;
  grid-auto-flow: dense;
  grid-column: 1 / -1;
  grid-template-columns: inherit;
}

.my-schedule [data-part='head'] [data-part='all-day-event'] {
  grid-column: calc(var(--ghost-scheduler-column) + 1) / span
    var(--ghost-scheduler-column-span);
}
```

In [rows](#rows), everything there are many of has its place as a share of the range, so a
zoom changes one width and not a thousand styles. The only child of the timeline has that
width, and your headings go before it:

```css
.my-rows [data-part='timeline'] {
  max-block-size: 24rem;
  overflow: auto;
}

.my-rows [data-part='timeline'] > div {
  padding-inline-start: 12rem;
  position: relative;
}

.my-rows [data-part='time-header'] {
  block-size: 3rem;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.my-rows [data-part='resource-heading'] {
  inline-size: 12rem;
  inset-inline-start: 0;
  margin-inline-start: -12rem;
  position: sticky;
}

/* As high as its lanes. A spacer stands for several rows that are not in the page. */
.my-rows :is([data-part='resource-row'], [data-virtual-spacer]) {
  block-size: calc(
    var(--ghost-scheduler-lanes) * var(--ghost-scheduler-row-lane)
  );
  position: relative;
}

.my-rows [data-part='event-cell'] {
  block-size: var(--ghost-scheduler-row-lane);
  inline-size: calc(
    100% * var(--ghost-scheduler-length) / var(--ghost-scheduler-range-minutes)
  );
  inset-block-start: calc(
    var(--ghost-scheduler-lane) * var(--ghost-scheduler-row-lane)
  );
  inset-inline-start: calc(
    100% * var(--ghost-scheduler-offset) / var(--ghost-scheduler-range-minutes)
  );
  position: absolute;
}
```

The lines, the bands and the cells of the header are placed as events are, with the same two
properties. If your rows have a border or a padding, add it to the spacer too,
`--ghost-scheduler-rows` times. Show `event-details` as a panel under the event while
its `data-state` is `open`. Avoid rules that look at siblings or children, such as
`:has()` or `+`, on anything in a row: they make a scroll through many events slow.

For [dragging](#rows-dragging), give `drop-place` and `draft-interval` the same size and place
as an event, and put the two edges at the ends of the `event-cell`:

```css
.my-rows :is([data-part='start-edge'], [data-part='end-edge']) {
  cursor: ew-resize;
  inline-size: 0.5rem;
  inset-block: 0;
  position: absolute;
}

.my-rows [data-part='start-edge'] {
  inset-inline-start: 0;
}

.my-rows [data-part='end-edge'] {
  inset-inline-end: 0;
}

.my-rows [data-part='drop-place'][data-refused] {
  border: 1px solid crimson;
}
```

The dragged event follows the pointer with an inline `translate`, so give it no transition
while it has `data-state="previewing"`.

Draw the row that has focus above the others, and the dragged row
(`data-state="previewing"`) above that, for example with `z-index`. A focused
event is then never covered by one that shares its lane under
[`countsAsOverlap`](#counts-as-overlap).

A short event's Time and Overlaps cells sit in `data-part="event-details"`.
Show them as a panel attached to the event while the row has focus, is
dragged (`data-state="previewing"`), is pending (`data-pending`) or shows a
rejection (`data-reschedule-error`), and
keep them visually hidden but readable otherwise; the theme recipe does this
with a container query on each row. Keep the Reschedule button at least 24 by 24 pixels. The
editor's reused parts carry `data-scheduler-part` (`editor`, `date-field`,
`time-field`, `occurrence-field`, `ends-at`, `draft-overlaps`,
`draft-outside-range`, `resource-field`, `reschedule-error`, `save`, `cancel`); pass `portalTo`
an element inside your theme scope so the theme recipes style them.

The Reschedule and Select buttons and the editor's Save and Cancel carry the
`ghost-button` class, so a theme scope styles them without consumer CSS:
Reschedule and Select are small neutral buttons (`data-tone="neutral"`,
`data-size="sm"`), Save the default button and Cancel a neutral one. Select
shows the short "Select" (`messages.selectButtonLabel`) and keeps "Select
Workshop" (`messages.selectButton`) as its accessible name. The
`reschedule-error` alert carries `data-tone="danger"`, so the inline alert
recipe shows a rejection as an error. None of them sets `data-themed`, so a
page without a theme scope leaves them unstyled, and your rules on their `data-part` and `data-scheduler-part`
hooks still win over the recipes.

<!-- @generated docs-api:styling/ghost-scheduler begin -->

<!-- Source: styling in packages/vue/manifests/ghost-scheduler.manifest.json, packages/vue/manifests/ghost-scheduler-agenda.manifest.json, packages/vue/manifests/ghost-scheduler-days.manifest.json, packages/vue/manifests/ghost-scheduler-editor.manifest.json, packages/vue/manifests/ghost-scheduler-root.manifest.json, packages/vue/manifests/ghost-scheduler-rows.manifest.json, packages/vue/manifests/ghost-scheduler-timeline.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                | Hook                                                                                                                                                                                                          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostSchedulerAgenda`   | `data-part="agenda"`                                                                                                                                                                                          | The named role="region" scroll surface (tabindex="0"). Attributes of the part land here, after those of the root other than class and style.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerAgenda`   | `data-part="day"`                                                                                                                                                                                             | An agenda day &lt;section&gt;, labeled by its heading (tabindex="-1" for focus recovery only).                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerAgenda`   | `data-part="day-heading"`                                                                                                                                                                                     | The day heading (h3 by default; headingLevel).                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerAgenda`   | `data-part="shaded-list"`                                                                                                                                                                                     | Named list of shaded intervals, in time order. In the agenda, each day that some of them meet has its own, between the heading and the events. In the other views there is one for the whole range after the zone label, visually hidden, because the bands show the same labels.                                                                                                                                                                                                 |
| `GhostSchedulerAgenda`   | `data-part="day-events"`                                                                                                                                                                                      | The &lt;ul&gt; of a day's events.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerAgenda`   | `data-part="all-day-event"`                                                                                                                                                                                   | One all-day event: its title and its dates, which day columns hide visually with an inline style. With day columns it is a banner, placed by --ghost-scheduler-column and --ghost-scheduler-column-span; in the agenda it comes first on each of its dates.                                                                                                                                                                                                                       |
| `GhostSchedulerAgenda`   | `data-part="item"`                                                                                                                                                                                            | An agenda event &lt;li&gt; (tabindex="-1" for programmatic focus only). It also carries the class and data-* attributes from eventAttrs.                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerAgenda`   | `data-part="title"`                                                                                                                                                                                           | The event slot content: the row header in the timeline, the first line of an agenda item, and in rows the line in the bar. In an all-day event, the allDayEvent slot content. In a resource-heading, the resource slot content. In the open panel of rows, event.title.                                                                                                                                                                                                           |
| `GhostSchedulerAgenda`   | `data-part="time"`                                                                                                                                                                                            | Event time text: the Time cell in the timeline (with the pending text, rejection reason and buttons), a line in the agenda. In day columns the cell can hold two texts: the visible one without the date of its column, and the full one for assistive technology.                                                                                                                                                                                                                |
| `GhostSchedulerAgenda`   | `data-part="resource"`                                                                                                                                                                                        | Only with resources: the title of the event's resource. A cell after Time in the grid, visually hidden with an inline style in resource columns, whose headings show it; a line after the time in the agenda.                                                                                                                                                                                                                                                                     |
| `GhostSchedulerAgenda`   | `data-part="overlaps"`                                                                                                                                                                                        | The Overlaps cell or line: the titles of the other shown events that overlap, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerAgenda`   | `data-part="event-status"`                                                                                                                                                                                    | Pending text while a request is outstanding, or a rejection that arrived after the editor closed. Part of the row's or button's description.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerAgenda`   | `data-part="reschedule-button"`                                                                                                                                                                               | Native Reschedule button of an editable event (tabindex="-1" in the timeline, where Enter or F2 on the row opens the editor). Its name adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                                                                              |
| `GhostSchedulerAgenda`   | `data-part="select-button"`                                                                                                                                                                                   | Native toggle button with aria-pressed when selectedEvents is bound or defaultSelectedEvents is supplied (tabindex="-1" in the timeline). Shows the short selectButtonLabel text; its aria-label adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                    |
| `GhostSchedulerAgenda`   | `data-part="empty-day"`                                                                                                                                                                                       | Content of an agenda day with no events (emptyDay slot).                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerAgenda`   | `data-part="empty"`                                                                                                                                                                                           | Content of the empty slot: no events in the range, or an invalid range.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerAgenda`   | `data-event-id` (presence)                                                                                                                                                                                    | On rows and agenda items: the event ID.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerAgenda`   | `data-editable` (presence)                                                                                                                                                                                    | Present on events that offer Reschedule.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerAgenda`   | `data-selected` (presence)                                                                                                                                                                                    | Present on selected events when selectedEvents is bound or defaultSelectedEvents is supplied.                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerAgenda`   | `data-pending` (presence)                                                                                                                                                                                     | Present on an event while a request for it is outstanding.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerAgenda`   | `data-reschedule-error` (presence)                                                                                                                                                                            | Present on an event with a rejection the editor did not show.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerAgenda`   | `data-overlapping` (presence)                                                                                                                                                                                 | Present on events that overlap another shown event, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerAgenda`   | `data-clipped-start` (presence)                                                                                                                                                                               | Present on events, and on banners of all-day events, that start before the range.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerAgenda`   | `data-clipped-end` (presence)                                                                                                                                                                                 | Present on events, and on banners of all-day events, that end after the range.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerAgenda`   | `data-day` (presence)                                                                                                                                                                                         | On agenda days and day column headings: the local date as YYYY-MM-DD.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerAgenda`   | `--ghost-scheduler-event-color`                                                                                                                                                                               | Set by your stylesheet on an event, through a class or data-* attribute from eventAttrs: its color. The scheduler recipes make the fill and the edge from it, with text that stays readable on any color; the primary color when unset.                                                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `data-part="head"`                                                                                                                                                                                            | Only with day or resource columns: the headings and the banners of all-day events, above the grid. It and the grid scroll sideways together.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerDays`     | `data-part="column-heading"`                                                                                                                                                                                  | The heading of a day or resource column, positioned by --ghost-scheduler-column. aria-hidden, because the time text of each event has its date, or its row the resource. On a day, data-day is the date, and data-today is on the one of now.                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-part="all-day-list"`                                                                                                                                                                                    | The list of the all-day events, named by messages.allDayEvents. Above the grid on the timeline, and last in the head with day columns. Not in the agenda, whose dates each list their own.                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerDays`     | `data-part="all-day-event"`                                                                                                                                                                                   | One all-day event: its title and its dates, which day columns hide visually with an inline style. With day columns it is a banner, placed by --ghost-scheduler-column and --ghost-scheduler-column-span; in the agenda it comes first on each of its dates.                                                                                                                                                                                                                       |
| `GhostSchedulerDays`     | `data-part="shaded-list"`                                                                                                                                                                                     | Named list of shaded intervals, in time order. In the agenda, each day that some of them meet has its own, between the heading and the events. In the other views there is one for the whole range after the zone label, visually hidden, because the bands show the same labels.                                                                                                                                                                                                 |
| `GhostSchedulerDays`     | `data-part="timeline"`                                                                                                                                                                                        | The named role="grid" scroll surface. Attributes of the part land here, after those of the root other than class and style; it sets --ghost-scheduler-range-minutes, and --ghost-scheduler-columns with columns.                                                                                                                                                                                                                                                                  |
| `GhostSchedulerDays`     | `data-part="header"`                                                                                                                                                                                          | Visually hidden header row of the timeline grid (Event, Time, Resource with resources, Overlaps).                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerDays`     | `data-part="axis"`                                                                                                                                                                                            | aria-hidden layer behind the rows. It has the hour labels, the day starts, the clock-change markers, the shaded intervals, the selected interval, the now marker and, with day columns, the clock times that a day does not have. Give it the timeline's height.                                                                                                                                                                                                                  |
| `GhostSchedulerDays`     | `data-part="hour"`                                                                                                                                                                                            | An hour label at a whole-hour wall-clock instant, positioned by --ghost-scheduler-offset. With day or resource columns its text is in a span, which can stay in view while the columns scroll sideways.                                                                                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `data-part="missing-time"`                                                                                                                                                                                    | Only with day columns: a clock time that this day does not have, because the clocks skip it there, only another shown day repeats it, or it is outside the range (column, offset and length). Hatched by the recipe.                                                                                                                                                                                                                                                              |
| `GhostSchedulerDays`     | `data-part="clock-change"`                                                                                                                                                                                    | A clock-change marker with its sentence; data-direction is forward or back.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerDays`     | `data-part="shaded-interval"`                                                                                                                                                                                 | One shaded interval, clipped to the range (offset and length), with its label as text. First in the axis, so everything else is drawn over it.                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerDays`     | `data-part="selected-interval"`                                                                                                                                                                               | The app-supplied selected interval, clipped to the range (offset and length).                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-part="draft-interval"`                                                                                                                                                                                  | The span being drawn while startCreate is bound (offset and length), with its times as text. Removed on release, before startCreate is called.                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerDays`     | `data-part="drop-place"`                                                                                                                                                                                      | aria-hidden. In rows, the place where a dragged event would go (offset, length and lane), with the times as text. Where checkReschedule refuses a place, it has the sentence, and it is in the event-details of the other two grids then.                                                                                                                                                                                                                                         |
| `GhostSchedulerDays`     | `data-part="now"`                                                                                                                                                                                             | The current-time marker when now is inside the range.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerDays`     | `data-part="row"`                                                                                                                                                                                             | A timeline event row (role="row"), the roving focus target. Positioned by --ghost-scheduler-offset, --ghost-scheduler-length, --ghost-scheduler-lane, --ghost-scheduler-lanes and, with day or resource columns, --ghost-scheduler-column. An editable, non-pending row is also the drag target, with behavioral touch-action and user-select inline styles. The empty grid's row also uses this part. An event row also carries the class and data-* attributes from eventAttrs. |
| `GhostSchedulerDays`     | `data-part="continuation"`                                                                                                                                                                                    | Only with day columns: an event that goes past midnight, drawn again in each later day. aria-hidden, with the geometry and the attributes of its row, eventAttrs included. A click on it focuses the row, and a drag from it moves the whole event.                                                                                                                                                                                                                               |
| `GhostSchedulerDays`     | `data-part="event"`                                                                                                                                                                                           | The visual event block inside a timeline row, a continuation or an event-cell.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerDays`     | `data-part="end-edge"`                                                                                                                                                                                        | aria-hidden pointer target at the end of an event, rendered when resizable allows an editable, draggable event whose end is inside the range. In day columns it is on the last day, and in rows there is none on a bar under 32 pixels. A drag of it changes the end; the editor's Duration field is the keyboard path. Not focusable.                                                                                                                                            |
| `GhostSchedulerDays`     | `data-part="title"`                                                                                                                                                                                           | The event slot content: the row header in the timeline, the first line of an agenda item, and in rows the line in the bar. In an all-day event, the allDayEvent slot content. In a resource-heading, the resource slot content. In the open panel of rows, event.title.                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `data-part="time"`                                                                                                                                                                                            | Event time text: the Time cell in the timeline (with the pending text, rejection reason and buttons), a line in the agenda. In day columns the cell can hold two texts: the visible one without the date of its column, and the full one for assistive technology.                                                                                                                                                                                                                |
| `GhostSchedulerDays`     | `data-part="resource"`                                                                                                                                                                                        | Only with resources: the title of the event's resource. A cell after Time in the grid, visually hidden with an inline style in resource columns, whose headings show it; a line after the time in the agenda.                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-part="overlaps"`                                                                                                                                                                                        | The Overlaps cell or line: the titles of the other shown events that overlap, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerDays`     | `data-part="event-details"`                                                                                                                                                                                   | Wrapper of the Time and Overlaps cells in a timeline row. Show it as a panel attached to a short event while the row has focus, is dragged, is pending or shows a rejection; otherwise keep it visually hidden but readable.                                                                                                                                                                                                                                                      |
| `GhostSchedulerDays`     | `data-part="event-status"`                                                                                                                                                                                    | Pending text while a request is outstanding, or a rejection that arrived after the editor closed. Part of the row's or button's description.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerDays`     | `data-part="reschedule-button"`                                                                                                                                                                               | Native Reschedule button of an editable event (tabindex="-1" in the timeline, where Enter or F2 on the row opens the editor). Its name adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                                                                              |
| `GhostSchedulerDays`     | `data-part="select-button"`                                                                                                                                                                                   | Native toggle button with aria-pressed when selectedEvents is bound or defaultSelectedEvents is supplied (tabindex="-1" in the timeline). Shows the short selectButtonLabel text; its aria-label adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                    |
| `GhostSchedulerDays`     | `data-part="empty"`                                                                                                                                                                                           | Content of the empty slot: no events in the range, or an invalid range.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `data-state="previewing"`                                                                                                                                                                                     | On data-state of an event while it is dragged. In the timeline and day columns it is drawn at the preview times; in rows it follows the pointer, and a drop-place shows them. Its text reads them. Removed on release or cancellation.                                                                                                                                                                                                                                            |
| `GhostSchedulerDays`     | `data-event-id` (presence)                                                                                                                                                                                    | On rows and agenda items: the event ID.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `data-editable` (presence)                                                                                                                                                                                    | Present on events that offer Reschedule.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerDays`     | `data-resizable` (presence)                                                                                                                                                                                   | Present on an event that has an edge to drag.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-gesture`: `resize`                                                                                                                                                                                      | On an event while an edge of it is dragged, beside data-state="previewing".                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerDays`     | `data-refused` (presence)                                                                                                                                                                                     | Present on a drop-place where checkReschedule refuses the event.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerDays`     | `data-selected` (presence)                                                                                                                                                                                    | Present on selected events when selectedEvents is bound or defaultSelectedEvents is supplied.                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-pending` (presence)                                                                                                                                                                                     | Present on an event while a request for it is outstanding.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerDays`     | `data-reschedule-error` (presence)                                                                                                                                                                            | Present on an event with a rejection the editor did not show.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `data-overlapping` (presence)                                                                                                                                                                                 | Present on events that overlap another shown event, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerDays`     | `data-clipped-start` (presence)                                                                                                                                                                               | Present on events, and on banners of all-day events, that start before the range.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerDays`     | `data-clipped-end` (presence)                                                                                                                                                                                 | Present on events, and on banners of all-day events, that end after the range.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerDays`     | `data-direction`: `forward`, `back`                                                                                                                                                                           | On clock-change markers.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerDays`     | `data-day` (presence)                                                                                                                                                                                         | On agenda days and day column headings: the local date as YYYY-MM-DD.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerDays`     | `data-today` (presence)                                                                                                                                                                                       | Present on the day column heading whose date is that of now.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerDays`     | `--ghost-scheduler-hour-size`                                                                                                                                                                                 | Consumer-set height of one elapsed hour on the timeline, in any CSS unit. PageUp and PageDown read it (48px when unset); a drag measures it when it activates and does not start when it is unset.                                                                                                                                                                                                                                                                                |
| `GhostSchedulerDays`     | `--ghost-scheduler-event-color`                                                                                                                                                                               | Set by your stylesheet on an event, through a class or data-* attribute from eventAttrs: its color. The scheduler recipes make the fill and the edge from it, with text that stays readable on any color; the primary color when unset.                                                                                                                                                                                                                                           |
| `GhostSchedulerDays`     | `--ghost-scheduler-gutter`                                                                                                                                                                                    | Set by your stylesheet: the width of the hour-label column, as a CSS length. Read by the scheduler recipe; 6.5rem when unset.                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `--ghost-scheduler-column-min-size`                                                                                                                                                                           | Set by your stylesheet: the least width of a day or resource column, as a CSS length. Read by the scheduler recipe; 8rem when unset. Narrower than all columns, the timeline scrolls sideways.                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerDays`     | `--ghost-scheduler-range-minutes`                                                                                                                                                                             | Set on the timeline: elapsed minutes in the range, or the minutes of the shared clock axis with day columns.                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerDays`     | `--ghost-scheduler-offset`                                                                                                                                                                                    | Set on rows, hour labels and markers: elapsed minutes from range.start, clipped to the range, or minutes on the shared clock axis with day columns. A dragged row carries its preview position.                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerDays`     | `--ghost-scheduler-length`                                                                                                                                                                                    | Set on rows and the selected interval: elapsed minutes shown in the range, or the height on the shared clock axis with day columns. A dragged row carries its preview length.                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `--ghost-scheduler-lane`                                                                                                                                                                                      | Set on rows: the event's lane in its overlap group, from 0.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerDays`     | `--ghost-scheduler-lanes`                                                                                                                                                                                     | Set on rows: the lane count of the event's overlap group.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerDays`     | `--ghost-scheduler-column`                                                                                                                                                                                    | Set with day or resource columns on headings, rows, continuations, markers and banners of all-day events: the column, from 0.                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerDays`     | `--ghost-scheduler-columns`                                                                                                                                                                                   | Set with day or resource columns on the head and the timeline: how many columns there are.                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerDays`     | `--ghost-scheduler-column-span`                                                                                                                                                                               | Set with day columns on the banners of all-day events: how many columns the banner covers.                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerEditor`   | `data-part="occurrence-option"`                                                                                                                                                                               | Label of an occurrence radio.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerEditor`   | `data-part="status"`                                                                                                                                                                                          | Visually hidden polite status element inside the dialog.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerEditor`   | `data-scheduler-part`: `editor`, `date-field`, `time-field`, `occurrence-field`, `duration-field`, `resource-field`, `ends-at`, `draft-overlaps`, `draft-outside-range`, `reschedule-error`, `save`, `cancel` | On the dialog and on the roots of the field, alert and other reused parts in it, which keep their own data-part.                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerEditor`   | `data-scheduler-editor` (presence)                                                                                                                                                                            | On the dialog: an ID that ties it to its root, because it is teleported.                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerRoot`     | `data-part="root"`                                                                                                                                                                                            | Outer element. Consumer class and style land here; data-view names the view inside, on a server only when the application sets it.                                                                                                                                                                                                                                                                                                                                                |
| `GhostSchedulerRoot`     | `data-part="time-zone"`                                                                                                                                                                                       | Visible zone label, followed by a sentence for each clock change in the range, the selected interval and the current time. Every view is described by it.                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerRoot`     | `data-part="status"`                                                                                                                                                                                          | Visually hidden polite status element.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `GhostSchedulerRoot`     | `data-ghost-scheduler` (presence)                                                                                                                                                                             | Present on the root.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `GhostSchedulerRoot`     | `data-view`: `timeline`, `days`, `agenda`, `rows`                                                                                                                                                             | On the root: the current view.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerRows`     | `data-part="shaded-list"`                                                                                                                                                                                     | Named list of shaded intervals, in time order. In the agenda, each day that some of them meet has its own, between the heading and the events. In the other views there is one for the whole range after the zone label, visually hidden, because the bands show the same labels.                                                                                                                                                                                                 |
| `GhostSchedulerRows`     | `data-part="all-day-list"`                                                                                                                                                                                    | The list of the all-day events, named by messages.allDayEvents. Visually hidden with an inline style, because the banners show the same titles.                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerRows`     | `data-part="timeline"`                                                                                                                                                                                        | The named role="treegrid" scroll surface. It is a role="grid" when no resource is in a group. Attributes of the part land here, after those of the root other than class and style. Its only child is as wide as the range, in pixels.                                                                                                                                                                                                                                            |
| `GhostSchedulerRows`     | `data-part="time-header"`                                                                                                                                                                                     | aria-hidden header at the top of the timeline. It has an empty resource-heading as the corner, two lines with a cell for each step of time, then the all-day events. Keep it in view with position: sticky.                                                                                                                                                                                                                                                                       |
| `GhostSchedulerRows`     | `data-part="all-day-event"`                                                                                                                                                                                   | One all-day event: a banner over its days. It is in the time-header, placed by offset, length and lane.                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `data-part="hour"`                                                                                                                                                                                            | A line at a step of an hour or more. It is behind the rows, positioned by --ghost-scheduler-offset.                                                                                                                                                                                                                                                                                                                                                                               |
| `GhostSchedulerRows`     | `data-part="day-start"`                                                                                                                                                                                       | A line at the start of a day, or of a longer step of the time-header.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerRows`     | `data-part="clock-change"`                                                                                                                                                                                    | A clock-change marker with its sentence; data-direction is forward or back.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerRows`     | `data-part="shaded-interval"`                                                                                                                                                                                 | One shaded interval, clipped to the range (offset and length), with its label as text. It is behind all rows, or in the row of its resource.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerRows`     | `data-part="selected-interval"`                                                                                                                                                                               | The app-supplied selected interval, clipped to the range (offset and length). It is behind all rows, or in the row of its resource.                                                                                                                                                                                                                                                                                                                                               |
| `GhostSchedulerRows`     | `data-part="draft-interval"`                                                                                                                                                                                  | The span being drawn while startCreate is bound (offset and length), with its times as text. Removed on release, before startCreate is called.                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerRows`     | `data-part="drop-place"`                                                                                                                                                                                      | aria-hidden. In rows, the place where a dragged event would go (offset, length and lane), with the times as text. Where checkReschedule refuses a place, it has the sentence, and it is in the event-details of the other two grids then.                                                                                                                                                                                                                                         |
| `GhostSchedulerRows`     | `data-part="now"`                                                                                                                                                                                             | The current-time marker when now is inside the range.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerRows`     | `data-part="resource-row"`                                                                                                                                                                                    | The row of a resource (role="row"). Its height is the number of its lanes, in --ghost-scheduler-lanes, times the height of a lane.                                                                                                                                                                                                                                                                                                                                                |
| `GhostSchedulerRows`     | `data-part="resource-heading"`                                                                                                                                                                                | The heading of a row (role="rowheader"), which can have the focus. Keep it at the inline start with position: sticky. The corner of the time-header has one too, without content.                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerRows`     | `data-part="group-toggle"`                                                                                                                                                                                    | Native button that opens or closes a group, for a pointer (tabindex="-1"). Its name is openGroup or closeGroup. It has no content, so a stylesheet draws it.                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerRows`     | `data-part="group-summary"`                                                                                                                                                                                   | Only in a closed group: what it hides. One is the text in its heading. The other is an aria-hidden layer with a child for each time in which a hidden row has an event (offset and length).                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerRows`     | `data-part="event-cell"`                                                                                                                                                                                      | An event (role="gridcell"), which can have the focus. Positioned by --ghost-scheduler-offset, --ghost-scheduler-length and --ghost-scheduler-lane. It also carries the class and data-* attributes from eventAttrs.                                                                                                                                                                                                                                                               |
| `GhostSchedulerRows`     | `data-part="event"`                                                                                                                                                                                           | The visual event block inside a timeline row, a continuation or an event-cell.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerRows`     | `data-part="end-edge"`                                                                                                                                                                                        | aria-hidden pointer target at the end of an event, rendered when resizable allows an editable, draggable event whose end is inside the range. In day columns it is on the last day, and in rows there is none on a bar under 32 pixels. A drag of it changes the end; the editor's Duration field is the keyboard path. Not focusable.                                                                                                                                            |
| `GhostSchedulerRows`     | `data-part="start-edge"`                                                                                                                                                                                      | Only in rows: the same as end-edge at the start of an event, which changes the start and keeps the end.                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `data-part="title"`                                                                                                                                                                                           | The event slot content: the row header in the timeline, the first line of an agenda item, and in rows the line in the bar. In an all-day event, the allDayEvent slot content. In a resource-heading, the resource slot content. In the open panel of rows, event.title.                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `data-part="event-details"`                                                                                                                                                                                   | The details panel of an event. It has the date, the times, the status, the buttons and the overlaps. Closed, it is visually hidden with an inline style, and read as the name of the event. An event that comes into view in a scroll gets it when the scroll has come to rest.                                                                                                                                                                                                   |
| `GhostSchedulerRows`     | `data-part="time"`                                                                                                                                                                                            | Event time text: the Time cell in the timeline (with the pending text, rejection reason and buttons), a line in the agenda. In day columns the cell can hold two texts: the visible one without the date of its column, and the full one for assistive technology.                                                                                                                                                                                                                |
| `GhostSchedulerRows`     | `data-part="event-status"`                                                                                                                                                                                    | Pending text while a request is outstanding, or a rejection that arrived after the editor closed. Part of the row's or button's description.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerRows`     | `data-part="reschedule-button"`                                                                                                                                                                               | Native Reschedule button of an editable event (tabindex="-1" in the timeline, where Enter or F2 on the row opens the editor). Its name adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                                                                              |
| `GhostSchedulerRows`     | `data-part="select-button"`                                                                                                                                                                                   | Native toggle button with aria-pressed when selectedEvents is bound or defaultSelectedEvents is supplied (tabindex="-1" in the timeline). Shows the short selectButtonLabel text; its aria-label adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                    |
| `GhostSchedulerRows`     | `data-part="overlaps"`                                                                                                                                                                                        | The Overlaps cell or line: the titles of the other shown events that overlap, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerRows`     | `data-part="empty"`                                                                                                                                                                                           | Content of the empty slot: no events in the range, or an invalid range.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `data-state="open"`                                                                                                                                                                                           | On data-state of an open group-toggle, and of event-details while the panel is shown.                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerRows`     | `data-state="closed"`                                                                                                                                                                                         | On data-state of the group-toggle of a closed group, and of event-details while the panel is hidden.                                                                                                                                                                                                                                                                                                                                                                              |
| `GhostSchedulerRows`     | `data-state="previewing"`                                                                                                                                                                                     | On data-state of an event while it is dragged. In the timeline and day columns it is drawn at the preview times; in rows it follows the pointer, and a drop-place shows them. Its text reads them. Removed on release or cancellation.                                                                                                                                                                                                                                            |
| `GhostSchedulerRows`     | `data-view`: `rows`                                                                                                                                                                                           | On the timeline. It tells it from the one of the other views.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `data-virtual-spacer` (presence)                                                                                                                                                                              | On the aria-hidden elements that take the place of rows outside the page. Two more measure a lane. Give them the height of a resource-row, times --ghost-scheduler-rows.                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerRows`     | `data-event-id` (presence)                                                                                                                                                                                    | On rows and agenda items: the event ID.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `data-editable` (presence)                                                                                                                                                                                    | Present on events that offer Reschedule.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerRows`     | `data-selected` (presence)                                                                                                                                                                                    | Present on selected events when selectedEvents is bound or defaultSelectedEvents is supplied.                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `data-pending` (presence)                                                                                                                                                                                     | Present on an event while a request for it is outstanding.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerRows`     | `data-reschedule-error` (presence)                                                                                                                                                                            | Present on an event with a rejection the editor did not show.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `data-overlapping` (presence)                                                                                                                                                                                 | Present on events that overlap another shown event, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerRows`     | `data-clipped-start` (presence)                                                                                                                                                                               | Present on events, and on banners of all-day events, that start before the range.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerRows`     | `data-clipped-end` (presence)                                                                                                                                                                                 | Present on events, and on banners of all-day events, that end after the range.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerRows`     | `data-direction`: `forward`, `back`                                                                                                                                                                           | On clock-change markers.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerRows`     | `data-resizable` (presence)                                                                                                                                                                                   | Present on an event that has an edge to drag.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `data-gesture`: `resize`                                                                                                                                                                                      | On an event while an edge of it is dragged, beside data-state="previewing".                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerRows`     | `data-refused` (presence)                                                                                                                                                                                     | Present on a drop-place where checkReschedule refuses the event.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerRows`     | `--ghost-scheduler-event-color`                                                                                                                                                                               | Set by your stylesheet on an event, through a class or data-* attribute from eventAttrs: its color. The scheduler recipes make the fill and the edge from it, with text that stays readable on any color; the primary color when unset.                                                                                                                                                                                                                                           |
| `GhostSchedulerRows`     | `--ghost-scheduler-resource-size`                                                                                                                                                                             | Set by your stylesheet: the width of the headings, as a CSS length. Read by the scheduler-rows recipe; 12rem when unset. Under 40rem the headings are lines of their own.                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerRows`     | `--ghost-scheduler-row-lane-size`                                                                                                                                                                             | Set by your stylesheet: the height of a lane, as a CSS length. 2.5rem when unset, and 1.75rem while events are drawn over whole days.                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerRows`     | `--ghost-scheduler-row-lane`                                                                                                                                                                                  | Set on the timeline: --ghost-scheduler-row-lane-size or its default at this zoom. Give each lane this height.                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `--ghost-scheduler-range-minutes`                                                                                                                                                                             | Set on the timeline: elapsed minutes in the range. A place in time is a share of it, in percent, so a zoom changes one width.                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerRows`     | `--ghost-scheduler-offset`                                                                                                                                                                                    | Set on everything with a place in time: elapsed minutes from range.start, clipped to the range. Under 160 pixels for a day, an event starts with its first day.                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerRows`     | `--ghost-scheduler-length`                                                                                                                                                                                    | Set where --ghost-scheduler-offset is, except on lines: elapsed minutes shown in the range. Under 160 pixels for a day, an event has whole days.                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerRows`     | `--ghost-scheduler-lane`                                                                                                                                                                                      | Set on events and banners: the lane, from 0.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerRows`     | `--ghost-scheduler-lanes`                                                                                                                                                                                     | Set on a resource-row and on a spacer: how many lanes it has. On the timeline: the lanes of the banners.                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerRows`     | `--ghost-scheduler-room`                                                                                                                                                                                      | Set on events and banners: the minutes between its end and the next one in its lane, or the end of the range. A title that does not fit inside can use them.                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerRows`     | `--ghost-scheduler-level`                                                                                                                                                                                     | Set on a resource-row when there are groups: its level, from 1.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerRows`     | `--ghost-scheduler-rows`                                                                                                                                                                                      | Set on a spacer: how many rows it stands for.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-part="head"`                                                                                                                                                                                            | Only with day or resource columns: the headings and the banners of all-day events, above the grid. It and the grid scroll sideways together.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerTimeline` | `data-part="column-heading"`                                                                                                                                                                                  | The heading of a day or resource column, positioned by --ghost-scheduler-column. aria-hidden, because the time text of each event has its date, or its row the resource. On a day, data-day is the date, and data-today is on the one of now.                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-part="all-day-list"`                                                                                                                                                                                    | The list of the all-day events, named by messages.allDayEvents. Above the grid on the timeline, and last in the head with day columns. Not in the agenda, whose dates each list their own.                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerTimeline` | `data-part="all-day-event"`                                                                                                                                                                                   | One all-day event: its title and its dates, which day columns hide visually with an inline style. With day columns it is a banner, placed by --ghost-scheduler-column and --ghost-scheduler-column-span; in the agenda it comes first on each of its dates.                                                                                                                                                                                                                       |
| `GhostSchedulerTimeline` | `data-part="shaded-list"`                                                                                                                                                                                     | Named list of shaded intervals, in time order. In the agenda, each day that some of them meet has its own, between the heading and the events. In the other views there is one for the whole range after the zone label, visually hidden, because the bands show the same labels.                                                                                                                                                                                                 |
| `GhostSchedulerTimeline` | `data-part="timeline"`                                                                                                                                                                                        | The named role="grid" scroll surface. Attributes of the part land here, after those of the root other than class and style; it sets --ghost-scheduler-range-minutes, and --ghost-scheduler-columns with columns.                                                                                                                                                                                                                                                                  |
| `GhostSchedulerTimeline` | `data-part="header"`                                                                                                                                                                                          | Visually hidden header row of the timeline grid (Event, Time, Resource with resources, Overlaps).                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerTimeline` | `data-part="axis"`                                                                                                                                                                                            | aria-hidden layer behind the rows. It has the hour labels, the day starts, the clock-change markers, the shaded intervals, the selected interval, the now marker and, with day columns, the clock times that a day does not have. Give it the timeline's height.                                                                                                                                                                                                                  |
| `GhostSchedulerTimeline` | `data-part="hour"`                                                                                                                                                                                            | An hour label at a whole-hour wall-clock instant, positioned by --ghost-scheduler-offset. With day or resource columns its text is in a span, which can stay in view while the columns scroll sideways.                                                                                                                                                                                                                                                                           |
| `GhostSchedulerTimeline` | `data-part="day-start"`                                                                                                                                                                                       | The first instant of each later local date in the range.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerTimeline` | `data-part="clock-change"`                                                                                                                                                                                    | A clock-change marker with its sentence; data-direction is forward or back.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerTimeline` | `data-part="shaded-interval"`                                                                                                                                                                                 | One shaded interval, clipped to the range (offset and length), with its label as text. First in the axis, so everything else is drawn over it.                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerTimeline` | `data-part="selected-interval"`                                                                                                                                                                               | The app-supplied selected interval, clipped to the range (offset and length).                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-part="draft-interval"`                                                                                                                                                                                  | The span being drawn while startCreate is bound (offset and length), with its times as text. Removed on release, before startCreate is called.                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerTimeline` | `data-part="drop-place"`                                                                                                                                                                                      | aria-hidden. In rows, the place where a dragged event would go (offset, length and lane), with the times as text. Where checkReschedule refuses a place, it has the sentence, and it is in the event-details of the other two grids then.                                                                                                                                                                                                                                         |
| `GhostSchedulerTimeline` | `data-part="now"`                                                                                                                                                                                             | The current-time marker when now is inside the range.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `GhostSchedulerTimeline` | `data-part="row"`                                                                                                                                                                                             | A timeline event row (role="row"), the roving focus target. Positioned by --ghost-scheduler-offset, --ghost-scheduler-length, --ghost-scheduler-lane, --ghost-scheduler-lanes and, with day or resource columns, --ghost-scheduler-column. An editable, non-pending row is also the drag target, with behavioral touch-action and user-select inline styles. The empty grid's row also uses this part. An event row also carries the class and data-* attributes from eventAttrs. |
| `GhostSchedulerTimeline` | `data-part="event"`                                                                                                                                                                                           | The visual event block inside a timeline row, a continuation or an event-cell.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerTimeline` | `data-part="end-edge"`                                                                                                                                                                                        | aria-hidden pointer target at the end of an event, rendered when resizable allows an editable, draggable event whose end is inside the range. In day columns it is on the last day, and in rows there is none on a bar under 32 pixels. A drag of it changes the end; the editor's Duration field is the keyboard path. Not focusable.                                                                                                                                            |
| `GhostSchedulerTimeline` | `data-part="title"`                                                                                                                                                                                           | The event slot content: the row header in the timeline, the first line of an agenda item, and in rows the line in the bar. In an all-day event, the allDayEvent slot content. In a resource-heading, the resource slot content. In the open panel of rows, event.title.                                                                                                                                                                                                           |
| `GhostSchedulerTimeline` | `data-part="time"`                                                                                                                                                                                            | Event time text: the Time cell in the timeline (with the pending text, rejection reason and buttons), a line in the agenda. In day columns the cell can hold two texts: the visible one without the date of its column, and the full one for assistive technology.                                                                                                                                                                                                                |
| `GhostSchedulerTimeline` | `data-part="resource"`                                                                                                                                                                                        | Only with resources: the title of the event's resource. A cell after Time in the grid, visually hidden with an inline style in resource columns, whose headings show it; a line after the time in the agenda.                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-part="overlaps"`                                                                                                                                                                                        | The Overlaps cell or line: the titles of the other shown events that overlap, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerTimeline` | `data-part="event-details"`                                                                                                                                                                                   | Wrapper of the Time and Overlaps cells in a timeline row. Show it as a panel attached to a short event while the row has focus, is dragged, is pending or shows a rejection; otherwise keep it visually hidden but readable.                                                                                                                                                                                                                                                      |
| `GhostSchedulerTimeline` | `data-part="event-status"`                                                                                                                                                                                    | Pending text while a request is outstanding, or a rejection that arrived after the editor closed. Part of the row's or button's description.                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerTimeline` | `data-part="reschedule-button"`                                                                                                                                                                               | Native Reschedule button of an editable event (tabindex="-1" in the timeline, where Enter or F2 on the row opens the editor). Its name adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                                                                              |
| `GhostSchedulerTimeline` | `data-part="select-button"`                                                                                                                                                                                   | Native toggle button with aria-pressed when selectedEvents is bound or defaultSelectedEvents is supplied (tabindex="-1" in the timeline). Shows the short selectButtonLabel text; its aria-label adds the event title. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                                                                                                    |
| `GhostSchedulerTimeline` | `data-part="empty"`                                                                                                                                                                                           | Content of the empty slot: no events in the range, or an invalid range.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerTimeline` | `data-state="previewing"`                                                                                                                                                                                     | On data-state of an event while it is dragged. In the timeline and day columns it is drawn at the preview times; in rows it follows the pointer, and a drop-place shows them. Its text reads them. Removed on release or cancellation.                                                                                                                                                                                                                                            |
| `GhostSchedulerTimeline` | `data-event-id` (presence)                                                                                                                                                                                    | On rows and agenda items: the event ID.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GhostSchedulerTimeline` | `data-editable` (presence)                                                                                                                                                                                    | Present on events that offer Reschedule.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerTimeline` | `data-resizable` (presence)                                                                                                                                                                                   | Present on an event that has an edge to drag.                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-gesture`: `resize`                                                                                                                                                                                      | On an event while an edge of it is dragged, beside data-state="previewing".                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerTimeline` | `data-refused` (presence)                                                                                                                                                                                     | Present on a drop-place where checkReschedule refuses the event.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerTimeline` | `data-selected` (presence)                                                                                                                                                                                    | Present on selected events when selectedEvents is bound or defaultSelectedEvents is supplied.                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-pending` (presence)                                                                                                                                                                                     | Present on an event while a request for it is outstanding.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GhostSchedulerTimeline` | `data-reschedule-error` (presence)                                                                                                                                                                            | Present on an event with a rejection the editor did not show.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `data-overlapping` (presence)                                                                                                                                                                                 | Present on events that overlap another shown event, as countsAsOverlap decides.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerTimeline` | `data-clipped-start` (presence)                                                                                                                                                                               | Present on events, and on banners of all-day events, that start before the range.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GhostSchedulerTimeline` | `data-clipped-end` (presence)                                                                                                                                                                                 | Present on events, and on banners of all-day events, that end after the range.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerTimeline` | `data-direction`: `forward`, `back`                                                                                                                                                                           | On clock-change markers.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GhostSchedulerTimeline` | `data-repeated` (presence)                                                                                                                                                                                    | Present on an hour label inside a repeated hour.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GhostSchedulerTimeline` | `--ghost-scheduler-hour-size`                                                                                                                                                                                 | Consumer-set height of one elapsed hour on the timeline, in any CSS unit. PageUp and PageDown read it (48px when unset); a drag measures it when it activates and does not start when it is unset.                                                                                                                                                                                                                                                                                |
| `GhostSchedulerTimeline` | `--ghost-scheduler-event-color`                                                                                                                                                                               | Set by your stylesheet on an event, through a class or data-* attribute from eventAttrs: its color. The scheduler recipes make the fill and the edge from it, with text that stays readable on any color; the primary color when unset.                                                                                                                                                                                                                                           |
| `GhostSchedulerTimeline` | `--ghost-scheduler-gutter`                                                                                                                                                                                    | Set by your stylesheet: the width of the hour-label column, as a CSS length. Read by the scheduler recipe; 6.5rem when unset.                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `--ghost-scheduler-column-min-size`                                                                                                                                                                           | Set by your stylesheet: the least width of a day or resource column, as a CSS length. Read by the scheduler recipe; 8rem when unset. Narrower than all columns, the timeline scrolls sideways.                                                                                                                                                                                                                                                                                    |
| `GhostSchedulerTimeline` | `--ghost-scheduler-range-minutes`                                                                                                                                                                             | Set on the timeline: elapsed minutes in the range, or the minutes of the shared clock axis with day columns.                                                                                                                                                                                                                                                                                                                                                                      |
| `GhostSchedulerTimeline` | `--ghost-scheduler-offset`                                                                                                                                                                                    | Set on rows, hour labels and markers: elapsed minutes from range.start, clipped to the range, or minutes on the shared clock axis with day columns. A dragged row carries its preview position.                                                                                                                                                                                                                                                                                   |
| `GhostSchedulerTimeline` | `--ghost-scheduler-length`                                                                                                                                                                                    | Set on rows and the selected interval: elapsed minutes shown in the range, or the height on the shared clock axis with day columns. A dragged row carries its preview length.                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `--ghost-scheduler-lane`                                                                                                                                                                                      | Set on rows: the event's lane in its overlap group, from 0.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GhostSchedulerTimeline` | `--ghost-scheduler-lanes`                                                                                                                                                                                     | Set on rows: the lane count of the event's overlap group.                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `GhostSchedulerTimeline` | `--ghost-scheduler-column`                                                                                                                                                                                    | Set with day or resource columns on headings, rows, continuations, markers and banners of all-day events: the column, from 0.                                                                                                                                                                                                                                                                                                                                                     |
| `GhostSchedulerTimeline` | `--ghost-scheduler-columns`                                                                                                                                                                                   | Set with day or resource columns on the head and the timeline: how many columns there are.                                                                                                                                                                                                                                                                                                                                                                                        |

The components on this page also set `[aria-selected]`, `[aria-readonly]`, `[aria-pressed]`, `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-scheduler end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so do the target and direction of its overlays.

<!-- @generated docs-api:vue/ghost-scheduler begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                    | Type                                                                                 | Default      | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvents`          | `readonly SchedulerAllDayEvent[]`                                                    | `"[]"`       | Events with dates and no times, such as a holiday or a conference. They are banners over the day columns, a list above the timeline, and in the agenda the first items of each of their dates. Display only: they have no Reschedule, selection or overlaps. Sorted by start, then array order.                                                                                                                                                                                               |
| `checkReschedule`       | `((request: SchedulerRequest, event: TEvent) => string \| undefined)`                | —            | Refuses a change before it is requested: return a sentence for people, such as "Tom is away on Monday.", or `undefined` to allow it. Called once for each new place of a dragged event, which shows the sentence, and on Save in the editor. Synchronous, without side effects. It is not asked about the events that are there, a new event, or `request`.                                                                                                                                   |
| `countsAsOverlap`       | `SchedulerOverlapPredicate<TEvent>`                                                  | —            | Narrows which events overlap. Called for each pair of shown events whose times intersect; return `false` when the pair does not count, for example because one of them is tentative. With `resources` it is called only for events of one resource. Drives the timeline lanes and every overlap text and announcement. Define it once: a new function on every render recomputes the layout every time. Without it, every intersecting pair overlaps.                                         |
| `defaultSelectedEvents` | `readonly string[]`                                                                  | —            | Turns selection on without `selectedEvents` and sets the first selection. An empty array starts with none. Read once; no effect while `selectedEvents` is bound.                                                                                                                                                                                                                                                                                                                              |
| `eventAttrs`            | `((event: TEvent) => SchedulerEventAttrs \| undefined)`                              | —            | Adds a `class` and `data-*` attributes to each shown event's root element, the row or the agenda item, and to the `continuation` parts of a row in day columns, for application CSS. Called during render, on the server too, so it must be pure. Any other name, and the scheduler's own `data-*` names, are dropped.                                                                                                                                                                        |
| `eventResource`         | `((event: TEvent) => string \| undefined)`                                           | —            | The resource of an event. Synchronous, without side effects. An event whose resource is not in `resources` is not shown in any view, so an application that has such events adds a resource such as "Unassigned".                                                                                                                                                                                                                                                                             |
| `events`                | `readonly TEvent[]`                                                                  | Required     | App-owned events. Never sorted, filtered, cloned or mutated. Display order is derived: by start instant, then end instant, then array order.                                                                                                                                                                                                                                                                                                                                                  |
| `features`              | `readonly SchedulerFeature[]`                                                        | `"[]"`       | What the application adds, each from a composable that it calls. Read once.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `formatTime`            | `((time: Time) => string)`                                                           | —            | Writes a time into the Start time field. Supply it with `parseTime`; `parseTime(formatTime(t))` must equal `t` for whole minutes. Defaults to English `h:mm AM`, or `HH:mm` when `locale` uses a 24-hour clock.                                                                                                                                                                                                                                                                               |
| `headingLevel`          | `SchedulerHeadingLevel` `2 \| 3 \| 4 \| 5 \| 6`                                      | `3`          | Level of the agenda's day headings.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `locale`                | `string`                                                                             | —            | `Intl` locale for text. Explicit so server and client format identically. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                                                                                                                                                                                                                                            |
| `messages`              | `Partial<SchedulerMessages>`                                                         | —            | Overrides for labels, descriptions and announcements.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `now`                   | `ZonedDateTime`                                                                      | —            | Optional current-time marker. Never computed by the scheduler.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `parseTime`             | `((text: string) => Time \| undefined)`                                              | —            | Parses the editor's Start time text into a time, or `undefined` when it cannot. Supply it together with `formatTime`. Defaults to an English parser of `H:mm`, `HH:mm`, `h:mm AM` and `h AM`.                                                                                                                                                                                                                                                                                                 |
| `portalTo`              | `GhostPortalTarget`                                                                  | —            | Teleport target for the editor and its pickers, so they can render inside a theme scope. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                                                                                                                                                                                                                                                                                                              |
| `range`                 | `SchedulerInterval`                                                                  | Required     | Visible instants, `end` exclusive. Required so server and client markup agree; never derived from the current time.                                                                                                                                                                                                                                                                                                                                                                           |
| `reassignable`          | `((event: TEvent) => boolean) \| boolean`                                            | `false`      | Which editable events can also change their resource: `true` for all of them, or a function that answers for one record. Synchronous, without side effects. An allowed event can be dragged into another resource's column and has a Resource field in the editor, and its requests can change `resource.proposed`, so an application that turns this on must save it as well as `proposed.start`. No effect without `resources`.                                                             |
| `requestReschedule`     | `((request: SchedulerRequest) => PromiseLike<SchedulerOutcome> \| SchedulerOutcome)` | —            | Makes editable events reschedulable. Called at most once per confirmed, changed move, length or resource with the original and proposed intervals in the display zone. Return or resolve `{ status: 'accepted' }` after applying the move to `events`, `{ status: 'rejected', message }`, or `{ status: 'canceled' }` when the user gave up in a dialog of the application. Without it no event offers Reschedule. Read when called, so a replaced callback takes effect on the next request. |
| `resizable`             | `((event: TEvent) => boolean) \| boolean`                                            | `false`      | Which editable events can also change their length: `true` for all of them, or a function that answers for one record. Synchronous, without side effects. An allowed event gets an end edge to drag on the timeline and a Duration field in the editor, and its requests can change `proposed.end`, so an application that turns this on must save `proposed.end` as well as `proposed.start`.                                                                                                |
| `resources`             | `readonly SchedulerResource[]`                                                       | —            | The rooms, people or machines that events belong to, in column order. In `timeline` each one is a column over the same time axis. In the other views it is text on the event. Events of different resources never overlap. Needs `eventResource`; without it, `resources` is ignored.                                                                                                                                                                                                         |
| `selectedEvents`        | `readonly string[]`                                                                  | —            | Controlled event selection (`v-model:selectedEvents`). Omit it for a selection the scheduler keeps (`defaultSelectedEvents`), or for no selection state at all. IDs of hidden or absent events are kept.                                                                                                                                                                                                                                                                                      |
| `selectedInterval`      | `SchedulerSelectedInterval`                                                          | —            | App-supplied selected time span. Display only; the scheduler never changes it.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `selectionMode`         | `SchedulerSelectionMode` `'multiple' \| 'single'`                                    | `"single"`   | Used only when `selectedEvents` is bound or `defaultSelectedEvents` is supplied.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `shadedIntervals`       | `readonly SchedulerShadedInterval[]`                                                 | `"[]"`       | App-supplied spans with a meaning, such as the hours an office is closed, drawn behind the events and listed as text. Display only: events can still be moved there. An interval that does not end after its start is left out.                                                                                                                                                                                                                                                               |
| `snapMinutes`           | `SchedulerSnapMinutes` `1 \| 5 \| 10 \| 15 \| 30 \| 60`                              | `15`         | Wall-clock snapping step for dragging and drawing on the timeline. A drag snaps to instants whose wall clock in `timeZone` reads a whole multiple of this many minutes, plus the event's own start; a repeated hour has both readings and a skipped hour has none.                                                                                                                                                                                                                            |
| `startCreate`           | `((interval: SchedulerInterval, context: SchedulerCreateContext) => void)`           | —            | Makes the empty timeline a place to draw a time span with a pointer. Called once for each span, in the display zone, with the resource of the column when it was drawn in one. The scheduler creates nothing and keeps nothing: the application takes over from there, for example by opening its own form. Drawing needs a pointer, so the application must also have a control, such as a New appointment button, that opens the same form.                                                 |
| `timeZone`              | `string`                                                                             | Required     | IANA zone ID used for every layout and text. Never read from the viewer's environment. An ID that `Intl` does not accept shows `UTC`.                                                                                                                                                                                                                                                                                                                                                         |
| `view`                  | `SchedulerView` `'agenda' \| 'days' \| 'rows' \| 'timeline'`                         | `"timeline"` | Which view renders. App-owned; the scheduler never changes it.                                                                                                                                                                                                                                                                                                                                                                                                                                |

| Slot          | Slot props                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvent` | `event: SchedulerAllDayEvent`                                                                                                                                                                                                                              | The title of an all-day event, in every view. Default: `event.title`. It may hold the app's own links and buttons. The dates follow it.                                                                   |
| `empty`       | —                                                                                                                                                                                                                                                          | Content when the range is invalid or no events intersect it.                                                                                                                                              |
| `emptyDay`    | `date: CalendarDate`                                                                                                                                                                                                                                       | Content of an agenda day with no events. Default: `messages.emptyDay`.                                                                                                                                    |
| `event`       | `event: TEvent`, `overlaps: readonly string[]`, `pending: boolean`, `preview: SchedulerInterval \| undefined`, `rescheduleError: string \| undefined`, `resource: SchedulerResource \| undefined`, `selected: boolean \| undefined`, `view: SchedulerView` | Event content in every view. Default: `event.title`. In the timeline it must not contain focusable content, because the row is the focus unit; in the agenda it may hold the app's own links and buttons. |
| `resource`    | `expanded: boolean \| undefined`, `level: number`, `resource: SchedulerResource`                                                                                                                                                                           | The heading of a column, when the timeline has one for each resource. Default: `resource.title`. Text, without controls: it is hidden from assistive technology, which gets the title with each event.    |

<!-- @generated docs-api:vue/ghost-scheduler end -->

### GhostSchedulerRoot

<!-- @generated docs-api:vue/ghost-scheduler-root begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-root.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                    | Type                                                                                 | Default    | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvents`          | `readonly SchedulerAllDayEvent[]`                                                    | `"[]"`     | Events with dates and no times, such as a holiday or a conference. They are banners over the day columns, a list above the timeline, and in the agenda the first items of each of their dates. Display only: they have no Reschedule, selection or overlaps. Sorted by start, then array order.                                                                                                                                                                                               |
| `checkReschedule`       | `((request: SchedulerRequest, event: TEvent) => string \| undefined)`                | —          | Refuses a change before it is requested: return a sentence for people, such as "Tom is away on Monday.", or `undefined` to allow it. Called once for each new place of a dragged event, which shows the sentence, and on Save in the editor. Synchronous, without side effects. It is not asked about the events that are there, a new event, or `request`.                                                                                                                                   |
| `countsAsOverlap`       | `SchedulerOverlapPredicate<TEvent>`                                                  | —          | Narrows which events overlap. Called for each pair of shown events whose times intersect; return `false` when the pair does not count, for example because one of them is tentative. With `resources` it is called only for events of one resource. Drives the timeline lanes and every overlap text and announcement. Define it once: a new function on every render recomputes the layout every time. Without it, every intersecting pair overlaps.                                         |
| `defaultSelectedEvents` | `readonly string[]`                                                                  | —          | Turns selection on without `selectedEvents` and sets the first selection. An empty array starts with none. Read once; no effect while `selectedEvents` is bound.                                                                                                                                                                                                                                                                                                                              |
| `eventAttrs`            | `((event: TEvent) => SchedulerEventAttrs \| undefined)`                              | —          | Adds a `class` and `data-*` attributes to each shown event's root element, the row or the agenda item, and to the `continuation` parts of a row in day columns, for application CSS. Called during render, on the server too, so it must be pure. Any other name, and the scheduler's own `data-*` names, are dropped.                                                                                                                                                                        |
| `eventResource`         | `((event: TEvent) => string \| undefined)`                                           | —          | The resource of an event. Synchronous, without side effects. An event whose resource is not in `resources` is not shown in any view, so an application that has such events adds a resource such as "Unassigned".                                                                                                                                                                                                                                                                             |
| `events`                | `readonly TEvent[]`                                                                  | Required   | App-owned events. Never sorted, filtered, cloned or mutated. Display order is derived: by start instant, then end instant, then array order.                                                                                                                                                                                                                                                                                                                                                  |
| `features`              | `readonly SchedulerFeature[]`                                                        | `"[]"`     | What the application adds, each from a composable that it calls. Read once.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `formatTime`            | `((time: Time) => string)`                                                           | —          | Writes a time into the Start time field. Supply it with `parseTime`; `parseTime(formatTime(t))` must equal `t` for whole minutes. Defaults to English `h:mm AM`, or `HH:mm` when `locale` uses a 24-hour clock.                                                                                                                                                                                                                                                                               |
| `headingLevel`          | `SchedulerHeadingLevel` `2 \| 3 \| 4 \| 5 \| 6`                                      | `3`        | Level of the agenda's day headings.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `locale`                | `string`                                                                             | —          | `Intl` locale for text. Explicit so server and client format identically. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                                                                                                                                                                                                                                            |
| `messages`              | `Partial<SchedulerMessages>`                                                         | —          | Overrides for labels, descriptions and announcements.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `now`                   | `ZonedDateTime`                                                                      | —          | Optional current-time marker. Never computed by the scheduler.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `parseTime`             | `((text: string) => Time \| undefined)`                                              | —          | Parses the editor's Start time text into a time, or `undefined` when it cannot. Supply it together with `formatTime`. Defaults to an English parser of `H:mm`, `HH:mm`, `h:mm AM` and `h AM`.                                                                                                                                                                                                                                                                                                 |
| `portalTo`              | `GhostPortalTarget`                                                                  | —          | Teleport target for the editor and its pickers, so they can render inside a theme scope. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                                                                                                                                                                                                                                                                                                              |
| `range`                 | `SchedulerInterval`                                                                  | Required   | Visible instants, `end` exclusive. Required so server and client markup agree; never derived from the current time.                                                                                                                                                                                                                                                                                                                                                                           |
| `reassignable`          | `((event: TEvent) => boolean) \| boolean`                                            | `false`    | Which editable events can also change their resource: `true` for all of them, or a function that answers for one record. Synchronous, without side effects. An allowed event can be dragged into another resource's column and has a Resource field in the editor, and its requests can change `resource.proposed`, so an application that turns this on must save it as well as `proposed.start`. No effect without `resources`.                                                             |
| `requestReschedule`     | `((request: SchedulerRequest) => PromiseLike<SchedulerOutcome> \| SchedulerOutcome)` | —          | Makes editable events reschedulable. Called at most once per confirmed, changed move, length or resource with the original and proposed intervals in the display zone. Return or resolve `{ status: 'accepted' }` after applying the move to `events`, `{ status: 'rejected', message }`, or `{ status: 'canceled' }` when the user gave up in a dialog of the application. Without it no event offers Reschedule. Read when called, so a replaced callback takes effect on the next request. |
| `resizable`             | `((event: TEvent) => boolean) \| boolean`                                            | `false`    | Which editable events can also change their length: `true` for all of them, or a function that answers for one record. Synchronous, without side effects. An allowed event gets an end edge to drag on the timeline and a Duration field in the editor, and its requests can change `proposed.end`, so an application that turns this on must save `proposed.end` as well as `proposed.start`.                                                                                                |
| `resources`             | `readonly SchedulerResource[]`                                                       | —          | The rooms, people or machines that events belong to, in column order. In `timeline` each one is a column over the same time axis. In the other views it is text on the event. Events of different resources never overlap. Needs `eventResource`; without it, `resources` is ignored.                                                                                                                                                                                                         |
| `selectedEvents`        | `readonly string[]`                                                                  | —          | Controlled event selection (`v-model:selectedEvents`). Omit it for a selection the scheduler keeps (`defaultSelectedEvents`), or for no selection state at all. IDs of hidden or absent events are kept.                                                                                                                                                                                                                                                                                      |
| `selectedInterval`      | `SchedulerSelectedInterval`                                                          | —          | App-supplied selected time span. Display only; the scheduler never changes it.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `selectionMode`         | `SchedulerSelectionMode` `'multiple' \| 'single'`                                    | `"single"` | Used only when `selectedEvents` is bound or `defaultSelectedEvents` is supplied.                                                                                                                                                                                                                                                                                                                                                                                                              |
| `shadedIntervals`       | `readonly SchedulerShadedInterval[]`                                                 | `"[]"`     | App-supplied spans with a meaning, such as the hours an office is closed, drawn behind the events and listed as text. Display only: events can still be moved there. An interval that does not end after its start is left out.                                                                                                                                                                                                                                                               |
| `snapMinutes`           | `SchedulerSnapMinutes` `1 \| 5 \| 10 \| 15 \| 30 \| 60`                              | `15`       | Wall-clock snapping step for dragging and drawing on the timeline. A drag snaps to instants whose wall clock in `timeZone` reads a whole multiple of this many minutes, plus the event's own start; a repeated hour has both readings and a skipped hour has none.                                                                                                                                                                                                                            |
| `startCreate`           | `((interval: SchedulerInterval, context: SchedulerCreateContext) => void)`           | —          | Makes the empty timeline a place to draw a time span with a pointer. Called once for each span, in the display zone, with the resource of the column when it was drawn in one. The scheduler creates nothing and keeps nothing: the application takes over from there, for example by opening its own form. Drawing needs a pointer, so the application must also have a control, such as a New appointment button, that opens the same form.                                                 |
| `timeZone`              | `string`                                                                             | Required   | IANA zone ID used for every layout and text. Never read from the viewer's environment. An ID that `Intl` does not accept shows `UTC`.                                                                                                                                                                                                                                                                                                                                                         |

| Slot      | Slot props | Description                                                            |
| --------- | ---------- | ---------------------------------------------------------------------- |
| `default` | —          | The view, the editor, and anything else that belongs to the scheduler. |

<!-- @generated docs-api:vue/ghost-scheduler-root end -->

### GhostSchedulerTimeline

<!-- @generated docs-api:vue/ghost-scheduler-timeline begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-timeline.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot          | Slot props                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvent` | `event: SchedulerAllDayEvent`                                                                                                                                                                                                                              | The title of an all-day event, in every view. Default: `event.title`. It may hold the app's own links and buttons. The dates follow it.                                                                   |
| `empty`       | —                                                                                                                                                                                                                                                          | Content when the range is invalid or no events intersect it.                                                                                                                                              |
| `event`       | `event: TEvent`, `overlaps: readonly string[]`, `pending: boolean`, `preview: SchedulerInterval \| undefined`, `rescheduleError: string \| undefined`, `resource: SchedulerResource \| undefined`, `selected: boolean \| undefined`, `view: SchedulerView` | Event content in every view. Default: `event.title`. In the timeline it must not contain focusable content, because the row is the focus unit; in the agenda it may hold the app's own links and buttons. |
| `resource`    | `expanded: boolean \| undefined`, `level: number`, `resource: SchedulerResource`                                                                                                                                                                           | The heading of a column, when the timeline has one for each resource. Default: `resource.title`. Text, without controls: it is hidden from assistive technology, which gets the title with each event.    |

<!-- @generated docs-api:vue/ghost-scheduler-timeline end -->

### GhostSchedulerDays

<!-- @generated docs-api:vue/ghost-scheduler-days begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-days.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot          | Slot props                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvent` | `event: SchedulerAllDayEvent`                                                                                                                                                                                                                              | The title of an all-day event, in every view. Default: `event.title`. It may hold the app's own links and buttons. The dates follow it.                                                                   |
| `empty`       | —                                                                                                                                                                                                                                                          | Content when the range is invalid or no events intersect it.                                                                                                                                              |
| `event`       | `event: TEvent`, `overlaps: readonly string[]`, `pending: boolean`, `preview: SchedulerInterval \| undefined`, `rescheduleError: string \| undefined`, `resource: SchedulerResource \| undefined`, `selected: boolean \| undefined`, `view: SchedulerView` | Event content in every view. Default: `event.title`. In the timeline it must not contain focusable content, because the row is the focus unit; in the agenda it may hold the app's own links and buttons. |

<!-- @generated docs-api:vue/ghost-scheduler-days end -->

### GhostSchedulerAgenda

<!-- @generated docs-api:vue/ghost-scheduler-agenda begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-agenda.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot          | Slot props                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvent` | `event: SchedulerAllDayEvent`                                                                                                                                                                                                                              | The title of an all-day event, in every view. Default: `event.title`. It may hold the app's own links and buttons. The dates follow it.                                                                   |
| `empty`       | —                                                                                                                                                                                                                                                          | Content when the range is invalid or no events intersect it.                                                                                                                                              |
| `emptyDay`    | `date: CalendarDate`                                                                                                                                                                                                                                       | Content of an agenda day with no events. Default: `messages.emptyDay`.                                                                                                                                    |
| `event`       | `event: TEvent`, `overlaps: readonly string[]`, `pending: boolean`, `preview: SchedulerInterval \| undefined`, `rescheduleError: string \| undefined`, `resource: SchedulerResource \| undefined`, `selected: boolean \| undefined`, `view: SchedulerView` | Event content in every view. Default: `event.title`. In the timeline it must not contain focusable content, because the row is the focus unit; in the agenda it may hold the app's own links and buttons. |

<!-- @generated docs-api:vue/ghost-scheduler-agenda end -->

### GhostSchedulerRows

<!-- @generated docs-api:vue/ghost-scheduler-rows begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-rows.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot          | Slot props                                                                                                                                                                                                                                                 | Description                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `allDayEvent` | `event: SchedulerAllDayEvent`                                                                                                                                                                                                                              | The title of an all-day event, in every view. Default: `event.title`. It may hold the app's own links and buttons. The dates follow it.                                                                                                                                                                                                               |
| `empty`       | —                                                                                                                                                                                                                                                          | Content when the range is invalid or no events intersect it.                                                                                                                                                                                                                                                                                          |
| `event`       | `event: TEvent`, `overlaps: readonly string[]`, `pending: boolean`, `preview: SchedulerInterval \| undefined`, `rescheduleError: string \| undefined`, `resource: SchedulerResource \| undefined`, `selected: boolean \| undefined`, `view: SchedulerView` | Event content in every view. Bindings: `SchedulerEventSlotProps<TEvent>` (`event`, `view`, `preview`, `resource`, `overlaps`, `selected`, `pending`, `rescheduleError`). Default: `event.title`. In the timeline it must not contain focusable content, because the row is the focus unit; in the agenda it may hold the app's own links and buttons. |
| `resource`    | `expanded: boolean \| undefined`, `level: number`, `resource: SchedulerResource`                                                                                                                                                                           | The heading of a column, when the timeline has one for each resource. Default: `resource.title`. Text, without controls: it is hidden from assistive technology, which gets the title with each event.                                                                                                                                                |

<!-- @generated docs-api:vue/ghost-scheduler-rows end -->

### `useGhostSchedulerRows()` {#use-ghost-scheduler-rows}

Call it in the component that has the scheduler in its template, and put what it returns in
`features`. One call belongs to one scheduler.

| Option            | Type                                                    | Default | Description                                                                                |
| ----------------- | ------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------ |
| `zoom`            | `Ref<number>`                                           | —       | The width of a day in pixels, in both directions                                           |
| `defaultZoom`     | `number`                                                | `960`   | The first width, without `zoom`                                                            |
| `minZoom`         | `number`                                                | `24`    | The smallest width, for every way to zoom                                                  |
| `maxZoom`         | `number`                                                | `2880`  | The largest width                                                                          |
| `zoomable`        | `MaybeRefOrGetter<boolean>`                             | `true`  | `false` leaves the wheel, two fingers and the `Alt` keys alone                             |
| `expanded`        | `Ref<readonly string[]>`                                | —       | The IDs of the open [groups](#groups), in both directions                                  |
| `defaultExpanded` | `readonly string[] \| 'all'`                            | `'all'` | The groups that are open at first, without `expanded`                                      |
| `createMinutes`   | `number`                                                | `60`    | How long a new event is that starts with `Insert`                                          |
| `onVisibleChange` | `(visible: SchedulerVisible) => void`                   | —       | What is [in view](#many-rows): `interval` and `resourceIds`                                |
| `messages`        | `MaybeRefOrGetter<Partial<GhostSchedulerRowsMessages>>` | —       | The texts of this view: `openGroup`, `closeGroup`, `groupSummary`, `emptyRow` and `zoomed` |

| Member              | What it is                                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `timeline`          | The time axis: `zoom`, `zoomTo`, `zoomIn`, `zoomOut`, `fit`, `scrollTo`, `visible`, `xOf` and `dateAtPoint`, as with [`useGhostTimeline`](../timeline.md)                |
| `rows`              | The rows that are not in a closed group, each with its `resource`, `level`, `expanded`, `lanes` and `events`, and `top` and `height` in pixels once the page is measured |
| `focusResource(id)` | Moves the focus to the heading of a row and scrolls to it. `false` when the row is not shown                                                                             |

### GhostSchedulerEditor

<!-- @generated docs-api:vue/ghost-scheduler-editor begin -->

<!-- Source: packages/vue/manifests/ghost-scheduler-editor.manifest.json. Run pnpm docs:api:write after it changes. -->

No props, events, or slots.

<!-- @generated docs-api:vue/ghost-scheduler-editor end -->

## Not in this release {#not-yet}

- A form for new events; [`startCreate`](#start-create) hands the times to
  yours. Selecting a time span with the keyboard on the timeline.
- Editing an end time, and more than one zone at a time.
- Dragging or editing [all-day events](#all-day). They have dates and no times, so change
  them in your own form.
- Recurrence rules. See [Weekly appointments](#weekly-appointments) for what to
  do instead.
- A month view. [Day columns](#days) show a day, a work week or a week, and
  [a calendar with the agenda of a day](#month) shows a month.
- Columns for days and [resources](#resources) at the same time. Show a week with
  [a row for each room](#rows), one day with a column for each, or a week with the room as
  text.
- Printing [rows](#rows). Print the agenda instead.
- One event in two resources.
