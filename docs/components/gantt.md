# GhostGantt

`GhostGantt` is a headless, date-only Gantt chart. It renders a schedule your
app supplies: a task list with titles, dates, and dependencies, beside a
timeline of bars, milestones, and connectors, with a
[divider](#split) between them. Planners can
inspect what blocks a task from the keyboard and propose new dates with
**Edit dates**, or by dragging a bar or its edges. The chart keeps no change: it
[asks your app for each one](#changes), and shows what your app then has.

Import it from `@ghostvue/vue`. It is headless, so it ships structure, ARIA,
and day offsets but no visual styles. On a page themed with
`@ghostvue/themes`, import the opt-in recipe
`@ghostvue/themes/recipes/gantt.css` to get the grid, bars, milestones,
connectors, and every state; otherwise bring your own CSS through the
[styling hooks](#styling). The full contract is the
[GhostGantt specification](/specs/gantt).

<GhostExample id="gantt/release-plan" />

Tab into the chart and move with the arrow keys. Each row reads its title and
dates, then what it depends on. Launch also lists a link to `qa`, a task that is
not in this schedule. `ArrowLeft` on Release collapses it and `ArrowRight`
expands it again. Another `Tab` goes to the divider.

## Table, chart or both {#split}

<GhostExample id="gantt/split-view" />

Drag the line between the table and the timeline, or focus it and use the keys
[below](#keyboard). Less than 48px from an end it snaps there, and the handle stays in
view to pull it back.

- **The position is one number,** the share of the table in percent: 0 is only the chart,
  and 100 only the table. Bind `v-model:split` to set it from your own controls, or pass
  `defaultSplit` for the first position only.
- **Without a number** the table is as wide as its columns, up to 60 percent. In a
  chart below 40rem it is as wide as the Task column. Set `split` back to `undefined` to
  return to that.
- **Save it on `split-end`.** That event comes once after each drag or key. `update:split`
  comes at every step of a drag. A new window size emits neither.
- **Columns that don't fit** are cut off, and a scrollbar below the table brings them into
  view. Task stays in place. A swipe over the table, or a wheel with `Shift`, does the same.
- **Only the chart** still has its rows for the keyboard and for screen readers. With only
  the table, nothing of the timeline is rendered.

`messages.splitLabel`, `splitOnlyChart` and `splitOnlyTable` are what screen readers hear.
To leave the divider out, [arrange the parts](#parts) without it.

## The date model {#dates}

Every date is a `CalendarDate` from `@internationalized/date`, which
`@ghostvue/vue` re-exports. A task's `schedule` is one of three kinds:

- `{ kind: 'span', start, finish }`: `finish` is **inclusive**, so June 1–3
  occupies three days. A one-day task has `start` equal to `finish`.
- `{ kind: 'milestone', date }`: a zero-duration point, drawn as a marker.
  A one-day span and a milestone are different kinds with different text.
- `{ kind: 'unscheduled' }`: the task has a row but no bar.

The chart never reads a time, an instant, or the viewer's time zone, and it
never converts dates to `Date` for layout. June 1–3 covers three day columns in
every time zone, including days with a DST change. Pass `range` (the inclusive
visible dates) and, if you want a marker, `today` yourself; the chart never
calls `new Date()`, so server and client markup match. A task partly outside
`range` keeps its full dates in the Dates column, and its bar is clipped.

Parent rows come from `parentId`. Sibling order is the order of `tasks`, and a
parent's span is your data: the chart draws it as supplied and never rolls up
its children. [`rollUpGanttParents`](#planning) works it out for you.

## Link tasks {#dependencies}

A dependency names two tasks and the edges it links. `type` is required, so a link
never depends on a default:

| `type`             | Links the predecessor's | To the successor's |
| ------------------ | ----------------------- | ------------------ |
| `finish-to-start`  | Finish                  | Start              |
| `start-to-start`   | Start                   | Start              |
| `finish-to-finish` | Finish                  | Finish             |
| `start-to-finish`  | Start                   | Finish             |

<GhostExample id="gantt/dependency-types" />

- **Text and line say the same.** Each row names the edges, as in "After Edit
  finishes (finish-to-finish, 2 days lag)", and the connector joins the same two. A
  milestone has one date for both edges.
- **Lag is a note.** `lagDays` is a whole number of days: `2` reads "2 days lag" and
  `-1` reads "1 day lead". The chart never checks the dates against it, moves a task
  or reports a conflict. If your lag counts working days, say so in your own
  `dependencyBefore` and `dependencyAfter` messages.
- **Your own messages.** If you replace those two messages, read
  `dependency.type` before you supply other types. A text that always says "finishes"
  is wrong for two of them.
- **Unknown types.** A link with any other `type` is not shown, and development
  builds warn.

## Save changes {#changes}

<GhostExample id="gantt/save-changes" />

Drag Build, or press `Enter` on its row and change a date. Then move Launch to June 28, which
this page refuses.

Set `editable: true` on the tasks that people can change, and pass one function,
`requestChange`. It gets every change and answers whether it counts:

```ts
async function requestChange(
  request: GanttChangeRequest,
): Promise<GanttOutcome> {
  const problem = await api.saveChanges(request.changes)
  if (problem) return { status: 'rejected', message: problem }
  project.value = applyGanttChanges(project.value, request.changes)
  return { status: 'accepted' }
}
```

- **One action is one call.** `request.changes` lists everything to change, with the values
  before it. `request.taskIds` are the tasks the person acted on.
  [`applyGanttChanges`](../tooling/core.md#gantt) applies the list to your tasks and links,
  in the browser or on a server.
- **Update your data, then accept.** The chart then announces the new dates ("Build: June 8
  to June 12."). In development, [GHOST315](../warnings.md#ghost315) tells you when you accept
  and the tasks are still the old ones.
- **Reject with a whole sentence.** The task goes back to its old dates, shows the message and
  has it announced. The message stays until the next change of that task.
  A narrow chart shows only the titles until someone moves the divider, so show the message on
  your page too.
- **Answer `canceled`** when the person gave up in a dialog of yours. The task goes back without
  a message.
- **While you save,** the chart shows the new dates, marked with `data-gantt-pending`. No other
  change can start; moving, scrolling and expanding work. For no wait at all, accept at once
  and save later. If that fails, put the old data back and explain it with a `taskErrors` entry.
- **New IDs.** When your server gives a link another ID than the one in the request, return
  `ids: { [requestedId]: savedId }` with `accepted`.
- **A failure of your function** counts as a rejection, with `messages.requestFailed`.

### Change tasks from your own controls {#own-changes}

The button in the example calls `request()` of the chart's [template ref](#template-ref). That
goes through the same function, with the same pending look and the same announcement:

```ts
chart.value?.request('edit', [setGanttTask(task, { schedule })])
```

`setGanttTask` from `@ghostvue/core/gantt` adds the values before the change. Without
`requestChange`, `request()` changes nothing and development builds log
[GHOST313](../warnings.md#ghost313).

## Edit dates {#edit-dates}

On an editable task (`editable: true`), `Enter` or `F2` on the row opens the
**Edit dates** dialog. The Edit dates button in the row does the same for
pointer and screen reader users. A span shows Start and Finish fields, a
milestone shows one Date field, and an unscheduled task shows empty Start and
Finish fields.

**Save** checks only that the fields are filled in and that Finish is not
before Start. It then closes the dialog, returns focus to the row, and asks for the change
once if the dates changed. Unchanged dates, **Cancel**, and `Escape` ask for nothing.

If the task's dates change while its dialog is open, the fields reset to the
new dates and the dialog says so ("Build changed to June 5 to June 7. Review
the dates and save again."). If the task is removed, the dialog closes and
focus moves to a nearby row. If it becomes read-only, the dialog closes as if
canceled.

### The event from before 0.12 {#edit-request}

<GhostExample id="gantt/edit-dates" />

Without `requestChange`, the chart emits `editRequest`. It works through all of 1.x. Use
[`requestChange`](#changes) in new code: it also carries links, waits for your server, and
needs no `taskErrors` to refuse a change.

```ts
interface GanttEditRequest {
  taskId: string
  intent:
    'move' | 'change-start' | 'change-finish' | 'change-dates' | 'schedule'
  proposed: GanttSpan | GanttMilestone
}
```

The intent is derived from the old and new dates. Moving Design from June 1–3
to June 3–5 is a `move` (same duration). Changing it to June 1–5 is a
`change-finish`. Giving an unscheduled task dates is a `schedule`.

The chart keeps showing the authoritative dates until you answer. Answer
**every** request in one of two ways:

- **Accept**: replace `tasks` with the revised schedule. You may also move
  other tasks by your own policy. The chart announces the accepted task
  ("Build: June 4 to June 8."). Describe any other changes you made with the
  exposed `announce()` method; when you call it in the same update, your
  message is read after the chart's.
- **Reject**: leave `tasks` unchanged and add a **new** `taskErrors` entry
  object for the task, even when the message repeats an earlier one. The row
  shows the message, describes itself with it, and announces it once. Focus is
  not moved. The planner can open Edit dates again; the dialog shows the
  message too.

A server can check the request with the same rules, with
[`@ghostvue/core/gantt`](../tooling/core.md#gantt).

When you accept a retry for a task that has an error, remove its entry in the
same update as the revised dates. The chart never hides or clears your
messages.

## Drag bars and edges {#gestures}

An editable span has three drag targets: its body moves the task, and its
start and finish edges (`data-part="start-edge"` and `"finish-edge"`) resize
it. A milestone has only its body. Read-only tasks have no targets.

- **Mouse and pen.** Press and move 4 pixels to start. Less movement is a
  click, which focuses the row. Pressing does not move focus; starting the
  drag focuses the task's row.
- **Touch.** Press and hold the bar or an edge for half a second. A swipe
  that starts sooner scrolls the page or the chart as usual, and a long press
  opens no callout. A second finger cancels.
- **Days, not pixels.** The drag snaps to whole calendar days (weekends are
  ordinary days). A move keeps the duration; a resize keeps at least one day.
  In right-to-left layouts dragging left is later.
- **Range.** A drag never leaves `range`: a move stops when either date
  reaches a boundary, and an edge stops at the boundary. Extend `range` when
  later or earlier dates should be reachable by dragging. An edge already
  outside `range` has no target, and a task that covers the whole range has
  no move target; Edit dates still works for both.
- **First dates.** An editable task without dates has no bar, so its empty row is the
  target. Drag from its first day to its last, in either direction, or hold a finger on
  a day first. A click or tap draws nothing. In the [example above](#edit-request), try
  it in the row of Docs.
- **Preview.** While dragging, the bar has `data-state="previewing"`, the
  row's Dates text shows the preview dates, and its connectors follow. Near
  the timeline's left or right edge the chart scrolls itself, never the page.

Releasing asks for the same change as Edit dates would for the same dates. With
`requestChange` the bar stays where it was dropped until you answer. With the
older [`editRequest`](#edit-request) it shows your dates until you change them. There, a
drag of the body is always a `move`, one of an edge is a `change-start` or
`change-finish`, and first dates are a `schedule` with a span.

`Escape`, the window losing focus, the page being hidden, or the browser
canceling the pointer stops the drag without a request. Your updates also stop
it: when the task's dates change, it is removed, its row is collapsed away,
or it becomes read-only, the drag ends, asks for nothing, and the chart
announces why ("Design changed to June 2 to June 4. Move canceled." or
"Resize canceled."). Renaming or reordering tasks does not interrupt it.

Edit dates stays the keyboard path and the precise one on touch screens.

## Change the time scale {#time-scale}

`timeScale` sets what the header counts until someone [zooms](#zoom): `day` (the default),
`week`, `month` or `quarter`. Your page renders the control and owns the value.

<GhostExample id="gantt/time-scale" />

- **Dates stay in days.** The scale changes the header, the lines and the width
  of a day. Requests, the Dates text and Edit dates are the same at every scale.
- **The view stays in place.** When the scale changes, the bar of the row that
  last had focus keeps its place on screen. If it is out of view, the date in the
  middle stays in the middle. Focus, selection and an open editor don't change.
- **Dragging needs days of at least 6px,** which the recipe has in `day` and `week`. In
  `month` and `quarter` a day is too narrow to hit, so bars and empty rows have no drag
  targets and Edit dates is the way to change dates. Changing the scale during a drag
  cancels it without a request.
- **Day width.** The [theme recipe](#theme-recipe) has a width for each scale. If
  you set `--ghost-gantt-day-width` yourself, your value applies at every scale, so
  set one for each, for example with `[data-time-scale='month']`.
- **Labels.** Weeks start on the first day of the week in `locale`. Replace
  `messages.quarter` to change "Q2".

## Zoom {#zoom}

<GhostExample id="gantt/zoom" />

Every chart zooms, from years down to single days. Hold `Ctrl` or `Cmd` and turn the wheel,
pinch on a trackpad or a touch screen, or press `Alt` with `+`, `-` or `0` in the chart. The
date under the pointer stays where it is.

- **Show buttons too.** Not everyone can pinch, or hold a key and turn a wheel. Call
  `zoomIn()`, `zoomOut()`, `zoomToFit()` and `scrollToDate(date)` on a
  [template ref](#template-ref), as above.
- **Zoom is the width of a day in pixels.** The [units of the header](../timeline.md#units)
  follow from it. `minZoom` and `maxZoom` are the limits, 0.2 and 120 by default.
- **Keep it yourself** with `v-model:zoom`, or set only the first one with `defaultZoom`.
  Without them nothing changes until someone zooms: the width comes from your CSS or the
  [recipe](#theme-recipe), and the units from `timeScale`. `update:zoom` has the final value
  as soon as a movement starts.
- **A change of `timeScale` ends the zoom** and goes back to the width that CSS has for the
  new scale. With `v-model:zoom`, set it to `undefined` in the same step.
- **Dragging** starts at 6px a day. Further out, bars and empty rows have no drag targets.
- **Movement.** Keys, buttons and your own changes glide with the spring of the theme. The
  wheel and two fingers follow the hand. Under reduced motion nothing glides.
- **More than one year?** The Dates column does not name the year. Add it with
  `messages.dates`, as the example does.
- **Turn it off** with `:zoomable="false"`, for example in a small chart of two weeks. On a
  phone, two fingers on the chart then zoom the page again. The functions still work.

Only the header cells near the visible days are in the page, so ten years cost no more than a
month. Rows do cost something: from a few hundred on, add a [row window](#long-charts).

## Undo and redo {#undo}

Your app accepts each change, so it is also the one that knows what to undo. Keep
the dates before and after every request you accept.

<GhostExample id="gantt/undo" />

Drag **Design** or change it with **Edit dates**, then press `Ctrl`+`Z` (`Command`+`Z`
on a Mac) in the chart, or **Undo Design**. `Ctrl`+`Shift`+`Z` and `Ctrl`+`Y` redo it.

- **Store the edit, derive the rest.** A step holds the one task the person changed.
  Release spans its children by this page's rule, so the page works it out again
  after each undo. If your app also moves other tasks when it accepts a request,
  store those in the same step, so that one undo restores them all.
- **Check before you restore.** Press **Teammate moves Build** after you moved Build
  yourself. Undo then refuses, because restoring the old dates would discard the
  teammate's change. Changes from other people add no step.
- **Say what happened.** An undo answers no request, so the chart does not announce
  it. The page does, with `announce()`.
- **Keep focus.** With nothing left to undo, the button is `aria-disabled` and not
  `disabled`, so a keyboard user who pressed it is not sent back to the page.

If you save each change on a server, treat an undo as a new change there too, and
restore the dates only when the server has accepted it.

## Working days, progress and baseline {#plan}

Your app knows which days are worked, how much of a task is done and what the
approved dates were. The chart draws all three and describes them with the row.

<GhostExample id="gantt/working-days" />

- **`isNonWorkingDay`** answers for one date, so it covers any weekend, holidays and a
  Saturday that is worked. In the `day` and `week` scales the chart shades those days.
  A span's details count the others: "3 working days".
- **Nothing is refused.** Dates and durations stay calendar days, dragging snaps to
  every day, and a request may start on a holiday. Reject or move it in your
  `editRequest` handler.
- **Define the function once.** The chart asks once for each date, and again when
  `tasks`, `range` or reactive state that the function reads changes. So holidays that
  load later appear by themselves. A new function on each render is asked again each
  time.
- **`progress`** on a task is a number from 0 to 100. The line in the bar shows that
  share of the whole task, also when `range` cuts the bar off.
- **`baseline`** on a task is a span or a milestone to compare with. It stays in place
  while the bar is dragged, and is also drawn for a task without dates.
- **The text comes first in the row's description**: "3 working days. 40% complete.
  Baseline June 3 to June 4, 2 days." Change it with `messages.taskDetails`, for
  example to add the difference from the baseline. The theme recipe hides it visually.
  To show the percent on screen, write it in the `bar` slot, as the example does.

## Plan while people drag {#live-planning}

`useGhostGanttPlanning` moves linked tasks along while someone drags. It also shows the critical
path, float, deadlines, limits and conflicts.

<GhostExample id="gantt/live-planning" />

Drag the end of Roof repair past June 14. Painting and Opening follow, and Opening misses its
deadline. Then drag Painting to an earlier day, which the link from Roof repair does not allow.

Pass what the composable returns to `features`, and import its recipe beside that of the chart:

```vue
<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import '@ghostvue/themes/recipes/gantt-planning.css'

const planning = useGhostGanttPlanning({ showCritical: true })
</script>

<template>
  <GhostGantt
    aria-label="Library renovation"
    v-bind="project"
    :range="range"
    :features="[planning]"
    :request-change="requestChange"
  />
</template>
```

- **One request for everything.** On release, [`requestChange`](#changes) gets the dragged task and
  each task that moves with it in one list, and the new plan in `request.plan`. Apply the list and
  accept, or reject it, and all of them go back. `Escape` puts them back during the drag.
- **Every way to change a date plans the same:** a drag, **Edit dates**, a new link, and
  [`request()`](#own-changes) from your own controls. `request.taskIds` still names only the tasks
  that the person changed.
- **Links and limits win.** A task that is dragged too far back gets the first dates that they
  allow. After the release the chart announces why: "Painting waits for Roof repair. It starts
  June 11."
- **Parents** get their dates from the tasks below them, so they can't be dragged or edited.
- **Working days** come from `isNonWorkingDay`, and for single tasks from `calendars`. A task keeps
  its number of working days when it moves over a weekend.
- **Nothing moves by itself.** Dates that break a link are drawn as they are and marked. For a
  button that repairs the plan, call `planning.replan()`. It sends a request with the action
  `replan`, or returns `false` when there is nothing to repair.
- **Past the end of `range`** the chart grows during a drag, as far as the tasks move. To keep
  them in view after that, make your `range` longer with `request.plan.finish`.
- **Without `requestChange`** the chart is read-only, and planning only draws and describes.

The rules are those of [`planGantt`](../tooling/core.md#gantt-plan), which a server can run too.

| Option          | Default  | What it does                                                                                                                                                                                                                                                       |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `showCritical`  | `false`  | Marks critical tasks and links, and makes the others quieter                                                                                                                                                                                                       |
| `showFloat`     | `false`  | Draws how far each task can slip before the plan ends later                                                                                                                                                                                                        |
| `criticalFloat` | `0`      | Tasks with this many working days of float or less are critical                                                                                                                                                                                                    |
| `gaps`          | `'keep'` | `keep` uses up free time between tasks before a later one moves. `close` also pulls later tasks back to the first date that their links allow. A task that someone drags later then gets the limit `startNoEarlierThan`, because it would not stay there otherwise |
| `messages`      |          | [Text](#planning-marks) in other words or another language                                                                                                                                                                                                         |

Each option can be a ref or a getter, so a switch on your page can turn it on. `planning.plan` is
the plan on the screen, also during a drag: its `finish`, and for each task in `tasks` its
`totalFloat`, `critical` and `daysLate`.

### What the chart shows and says {#planning-marks}

These fields of a task are all optional:

```ts
const task: GanttTask = {
  id: 'shelves',
  title: 'Shelves',
  schedule: { kind: 'span', start, finish },
  constraints: { startNoEarlierThan: new CalendarDate(2027, 6, 8) },
  deadline: new CalendarDate(2027, 6, 18),
}
```

Each mark has a shape of its own, so nobody needs to see its color. The row says the same in its
description, also while someone drags.

| What                                                     | On the chart                                            | In the row                                                                       | `messages` |
| -------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------- |
| Critical task, with `showCritical`                       | A thick frame and thicker links. Other tasks are hollow | "Critical."                                                                      | `critical` |
| Float, with `showFloat`                                  | A hatched tail after the bar                            | "4 working days of float.", or "1 working day behind." when a deadline is missed | `float`    |
| `deadline`                                               | A dashed line with a flag, solid when it is missed      | "Deadline June 18, 2 working days late."                                         | `deadline` |
| `constraints`                                            | A bracket before the first or after the last day        | "Starts no earlier than June 8."                                                 | `limit`    |
| `manual: true`, a task that planning leaves alone        | No mark, only `data-gantt-manual` for your CSS          | "Set by hand."                                                                   | `manual`   |
| Dates that break a link or a limit, or a circle of links | A dashed link with an exclamation mark                  | "Conflict: the link from Design allows June 8 at the earliest."                  | `conflict` |
| The end of the plan moves                                |                                                         | Announced: "The plan ends June 21, 3 working days later."                        | `planEnds` |
| A link or limit holds a task back                        |                                                         | Announced: "Painting waits for Roof repair. It starts June 11."                  | `heldBack` |

A deadline only warns. A limit moves the task, or keeps it from moving.

## Work out what else moves {#planning}

In a chart that people edit, [planning](#live-planning) does all of this. For a page that draws
a plan of its own, three functions in `@ghostvue/core/gantt` do single steps of it. They take
the same `tasks`, `dependencies` and `isNonWorkingDay` as the chart, return what they found, and
change nothing. They need no Vue, so a server can use them too. Install `@ghostvue/core` in the
same version as `@ghostvue/vue`.

| Function              | Answers                                                       |
| --------------------- | ------------------------------------------------------------- |
| `pushGanttSuccessors` | Which later tasks must move so that no link is broken?        |
| `rollUpGanttParents`  | Which dates does each parent get from the tasks below it?     |
| `findGanttSlack`      | How many working days can each task slip before the end does? |

### Preview a delay {#cascade}

<GhostExample id="gantt/cascade-preview" />

Give **Design** a later finish. The page calls `pushGanttSuccessors` with that task in
`from`, rolls up Release, and shows the result with the accepted dates as `baseline`.
**Accept** saves all of it at once. **Cancel** renders the accepted plan again.

- **Only later.** A push never moves a task earlier and closes no gaps. A moved task
  starts on the first working day that keeps all its links, and keeps its number of
  working days.
- **`from`** names the tasks that changed. Only what follows them is looked at. Leave
  it out to check the whole plan.
- **Links** count as in [this table](/specs/gantt#gantt-additions-0-10-functions), with
  `lagDays` in calendar days.
- **Read-only tasks** are in the result like all others. Look through `changes` before
  you save, and refuse the edit if one of them must not move.

### Critical path {#critical-path}

<GhostExample id="gantt/critical-path" />

`findGanttSlack` returns a number of working days for each task. 0 or less is critical.
Mark those tasks with [`taskAttrs`](#task-attrs), and say it in words in the `task` slot.
Pass `finish` to measure against a deadline instead of the last date in the plan. A task
that already ends after it has a negative number.

### Parents, circles and missing dates {#planning-problems}

- **Parents never move and have no slack.** A link from or to a parent counts for the
  tasks below it, whatever dates the parent itself has. That works for
  `finish-to-start` in both directions, `start-to-start` to a parent and
  `finish-to-finish` from one. The other combinations have no single answer.
- **`problems`** lists each link that was not counted, with a `reason`: `cycle`,
  `missing-task`, `unscheduled` or `parent-link`. Tasks in a circle of links, and those
  after one, stay where they are. Tell people when the list is not empty, because the
  answer is then not complete.
- **Not a scheduling engine.** The functions know no resources, no fixed dates, no hours
  and no calendar for each person. If your server has such rules, let it decide.

### Work by person {#resources}

What counts as too much work differs in each app, so this is an example and not an API.
Each person is a parent row. The page adds up the work of each day and adds an
**Overloaded** row for each period above 100%.

<GhostExample id="gantt/resources" />

Give **Icons** to Sam: the Overloaded row goes away, and the page says so with
`announce()`.

## Draw links between tasks {#draw-links}

<GhostExample id="gantt/draw-links" />

Drag from the circle after Design to the left half of Docs: Docs now waits for Design.

With [`requestChange`](#changes) and `link-handles`, each task with dates has a handle beside
its start and one beside its finish. A drag from one of them to another task asks your
function once, on release, for an `add-dependency` change:

```ts
function requestChange({ changes }: GanttChangeRequest): GanttOutcome {
  const project = { tasks, dependencies: dependencies.value }
  dependencies.value = applyGanttChanges(project, changes).dependencies ?? []
  return { status: 'accepted' }
}
```

- **The pressed task comes first,** and the other one waits for it. The two ends give the
  `type`: from a finish to the start half of a bar is `finish-to-start`. A link always
  joins a milestone at its start.
- **You keep the links.** Check for circles, and refuse one with a sentence that says why.
  [`pushGanttSuccessors`](#planning) finds circles, as the example shows. A link that is
  there already asks for nothing.
- **Add a form that does the same.** The handles need a pointer and are hidden from screen
  readers. Offer two selects for the tasks, one for the type, and a way to remove a link.
  Send both through [`request()`](#own-changes). In development, the first drawn link
  reminds you of the form with a [warning](/warnings#ghost312).
- **Read-only tasks have handles too,** because a link moves no dates. A task without dates
  has none, and neither does an end that `range` cuts off.
- **Touch.** Hold a finger on a handle first, as for [dragging a bar](#gestures). `Escape`
  cancels, and a release beside the other tasks does nothing.
- **Without `requestChange`**, `startDependency` shows the handles and gets each drawn link,
  as before 0.12. It is deprecated, and works through all of 1.x.

## Columns for owner and status {#columns}

<GhostExample id="gantt/columns" />

`columns` sets what stands between Dates and the timeline, in order: your own columns, and
`'dependencies'` for the one the chart fills. Without the prop, only Dependencies is there.

```ts
const columns = [
  { id: 'owner', header: 'Owner', text: (task) => owners[task.id] ?? '' },
  'dependencies',
] as const
```

- **Task and Dates always come first.** Task names the row, and Dates holds its **Edit
  dates** button.
- **`text`** is what the cell says, and an empty string is an empty cell. For more than
  text, such as a badge, fill the `cell` slot. It gets the `task`, the `column` and the
  state of the row. Put nothing in it that takes the focus, because rows are the only
  stops for the keyboard.
- **Hidden Dependencies are still read aloud.** Without `'dependencies'`, or with `[]`,
  that column is only out of view. The connectors are drawings, so screen readers need its
  text to say what a task waits for.
- **Your columns are not read with each row.** Screen reader users reach them with their
  usual table commands. Put a fact that everyone must hear on every row in the `task` slot.
- **Width.** Set `--ghost-gantt-column-width` on the chart for all your columns. The
  [recipe](#theme-recipe) uses `8rem` without it and cuts longer text off.
- **Editing and sorting are not included.** Use [`GhostDataGrid`](./data-grid.md) or a
  form to change such values, and sort `tasks` yourself.

## Long charts {#long-charts}

<GhostExample id="gantt/long-plan" />

Choose **Open all regions** and scroll through 6,020 rows, or focus a row and press
<kbd>End</kbd> to jump to the last one.

With a row window, only the rows near the visible ones are in the page. The browser's own
search and [printing](#print) then reach only those rows. Use it from a few hundred rows
on, and leave it out of a chart that you print.

```vue
<script setup lang="ts">
const rowWindow = useGhostGanttRowWindow()
</script>

<template>
  <GhostGantt class="plan" :row-window="rowWindow" … />
</template>

<style scoped>
.plan {
  max-block-size: 30rem;
}
</style>
```

- **A limited height.** Limit the height of the chart, as above. Without the
  [recipe](#theme-recipe), set it on `[data-part='view']` instead, with `overflow: auto`.
  Otherwise every row is mounted, and [GHOST085](../warnings.md#ghost085) says so in
  development.
- **From the start.** Pass `rowWindow` in the first render. A chart that gets it later keeps
  mounting every row. You can take it away again, which mounts all rows.
- **Keys and `focusTask()`** reach every row that is not collapsed, with one press or call.
- **Place.** When rows are added, removed, opened or closed, the first visible row stays
  where it is. That includes a filter: call `focusTask()` if you want to show a match.
- **Screen readers** hear the position in the whole chart. The chart also sets
  `aria-rowcount` and `aria-rowindex`.
- **Links** to rows that are not mounted are drawn and named as always.
- **Row height.** All rows have the same height. Set it with `--ghost-gantt-row-height`, and
  leave no margin or gap between rows.
- **Your CSS.** Rows and lanes are in elements of their own, which stay in the page so that
  a scroll is smooth. Write `[data-part='treegrid'] [data-part='row']`, without `>`, and
  don't count rows with `:nth-child()`.
- **Options.** `overscan` is the number of rows past each edge, 5 by default.
  `initialRowCount` is the number of rows in the server's HTML, 20 by default.

In tests that run without a layout, such as jsdom, every row is mounted.

## Arrange the parts yourself {#parts}

`GhostGantt` is made of nine exported parts. Write them yourself to add something of your
own, to leave a part out, or to replace one.

<GhostExample id="gantt/own-layout" />

```vue-html
<GhostGanttRoot aria-label="Release plan" :tasks :dependencies :range>
  <GhostGanttView>
    <GhostGanttTable />
    <GhostGanttDivider />
    <GhostGanttTimeline>
      <GhostGanttGrid />
      <GhostGanttLinks />
      <GhostGanttBars />
    </GhostGanttTimeline>
  </GhostGanttView>
  <GhostGanttEditor />
</GhostGanttRoot>
```

This is exactly what `GhostGantt` renders.

| Part                 | Holds                                                            | Slots                   |
| -------------------- | ---------------------------------------------------------------- | ----------------------- |
| `GhostGanttRoot`     | The state. It takes the [props and events](#api) of `GhostGantt` | `default`               |
| `GhostGanttView`     | What scrolls: both sides                                         | `default`               |
| `GhostGanttTable`    | The rows, with all text and keys                                 | `task`, `cell`, `empty` |
| `GhostGanttDivider`  | The line between the sides                                       | None                    |
| `GhostGanttTimeline` | The header with the days, and room to draw on them               | `default`               |
| `GhostGanttGrid`     | Days off, lines of weeks or months, and today                    | None                    |
| `GhostGanttLinks`    | The lines between tasks                                          | None                    |
| `GhostGanttBars`     | The bars, which can be dragged                                   | `bar`                   |
| `GhostGanttEditor`   | The [Edit dates](#edit-dates) dialog                             | None                    |

- **Root, view and table are always needed.** The table has the text and the keys of the
  chart. To show only the chart, set `split` to `0`. Without the table, development builds
  log [GHOST310](../warnings.md#ghost310).
- **Leave out `GhostGanttEditor`** if nobody edits dates, or show
  [an editor of your own](#own-editor). Its dialog, date pickers and calendar are more than
  half of the JavaScript of `GhostGantt`: 32 of 61 kB, compressed.
- **Anything can be in the root,** such as a toolbar above the view. In the timeline, the
  order of the parts decides what is drawn over what.
- **All parts share one [recipe](#theme-recipe),** and the same
  [styling hooks](#styling-hooks).

### Draw your own {#own-parts}

<GhostExample id="gantt/own-bars" />

Call `useGhostGantt()` in a component inside `GhostGanttRoot`:

```ts
const { rows, mountedRows, timeline, selected, focusTask, announce } =
  useGhostGantt()
```

- **`rows`** are the tasks that are not in a closed parent, each with its `number`, `level`,
  `top` and `height` in pixels. **`mountedRows`** are those that a
  [row window](#long-charts) has in the page. Draw only these.
- **`timeline.xOf(date)`** is where a day starts, in pixels from the start side. Use it with
  `inset-inline-start`, and it is right in both text directions. Before the chart is in a
  page, as on a server, every position is 0.
- **`timeline.dateAtPoint(clientX)`** is the day at a point of the screen, and the first or
  last day beside the timeline.
- **`timeline` has the zoom too,** and the days in view: it is what
  [`useGhostTimeline`](../timeline.md#result) returns. `xOf` changes in each frame of a zoom,
  so for more than a few dozen drawings use [shares of the range](#positions) instead.
- **Say it in the table too.** The timeline is hidden from screen readers. Put what you draw
  into a [column](#columns) or the `task` slot.
- **Dragging belongs to `GhostGanttBars`.** To change only what is in a bar, keep that part
  and use its `bar` slot.

### Your own editor {#own-editor}

Leave out `GhostGanttEditor` and show your own form while `editing` has an ID. `Enter`,
`F2`, the Edit dates button and `openEditor` set it. This page asks for a number of days.
Give **Tiling** 14 days to see a refusal, then try fewer:

<GhostExample id="gantt/own-editor" />

`useGhostGantt()` has what an editor needs:

```vue
<!-- WorkEditor.vue, inside GhostGanttRoot -->
<script setup lang="ts">
import { setGanttTask } from '@ghostvue/core/gantt'
import { useGhostGantt, type GanttTask } from '@ghostvue/vue'

const { closeEditor, editing, request } = useGhostGantt()

async function save(task: GanttTask, schedule: GanttTask['schedule']) {
  const outcome = await request('edit', [setGanttTask(task, { schedule })])
  if (outcome.status === 'accepted') closeEditor()
}
</script>
```

- **`openEditor(id)`** opens the editor for a task from a control of your own. It returns
  `false` if the task can't be edited now: it is read-only, another one is being edited or
  dragged, or a change waits for its answer.
- **`request`** calls [`requestChange`](#changes), as a drag does, and gives the outcome back.
  Your form stays open until you call `closeEditor()`, which gives the focus back to the row.
- **If the task goes away** or becomes read-only, `editing` is `null` again.
- **Messages.** The chart announces each outcome. A modal dialog keeps screen readers away
  from the rest of the page, so show a refusal inside it in an element that is announced, as
  the example does.
- **Without any editor,** dates could only be dragged, and `Enter` would do nothing.
  Development builds log [GHOST316](../warnings.md#ghost316) if a task is editable and
  nothing reads `editing`.

## Selection {#selection}

Rows have no selection state unless you bind `v-model:selected`, or pass
`defaultSelected` for a selection the chart keeps itself (`[]` starts with
none). Then `Space`
selects the focused row (`selectionMode="single"`) or toggles it
(`selectionMode="multiple"`), and the arrow keys only move focus. The chart
never drops an ID from `selected` because its row is hidden, filtered out, or
missing: it cannot tell a deletion from a filter. With `v-model:selected`,
remove the ID yourself after you confirm a deletion.

Expansion works the same way with `v-model:expanded`, or uncontrolled with
`defaultExpanded` (all parents by default). IDs that are not parents are kept
in the emitted array.

## Print a timeline {#print}

With the [recipe](#theme-recipe), a chart prints the way paper needs it: it
stops scrolling and prints every row, the header and the table are no longer
sticky, the divider, the Edit dates buttons and edge grips are hidden, and bars,
milestones and the day grid print even when the reader has background graphics
turned off. A hover or focus ring left over from the screen does not print. The
[theme print defaults](/themes/default#print) already print the light palette
and hide an open Edit dates dialog. Paper shows what the [divider](#split) shows: set
`split` before you print to get only the table, only the chart, or both.

Printing the page as it is prints the live chart once, with one header at the
top, and a row may be cut at a page edge. To repeat the task names and date
headings on every page, add a print preview like the one below. It is app
code, not a component: one `GhostGantt` per printed page, each showing a
window of rows under its own header.

<GhostExample id="gantt/print-preview" />

Open **Print preview**, set the dates to April 1 to June 30, 2027 and choose
Letter: the preview shows two sheets of three pages each. Build runs from May
24 to June 11, so it ends in a dashed edge on the first sheet and continues
from one on the second, and both Dates cells read its full dates.
Localization stays collapsed, so its tasks print on no page.

- **Same inputs.** The preview passes the screen chart's `tasks`,
  `dependencies`, `expanded`, `today`, `locale`, `dir` and `messages`, and the
  same slot content. Bind `v-model:expanded` on the screen chart so the
  preview knows which groups are collapsed. Tasks go in as read-only copies
  (`{ ...task, editable: false }`) and `selected` and `taskErrors` are left
  out: paper shows the schedule, not the current edit.
- **Range.** The preview opens with the chart's `range`, and the reader
  changes it with two date fields. A wider range needs no second request,
  because `tasks` is your filtered list, not a window of dates. If your app
  loads tasks by visible dates, load the new range first.
- **Sheets.** A sheet holds whole months while each day stays at least 6px
  wide next to the 37rem task list, so on Letter two 31-day months never share
  a sheet. Every sheet uses the same day width, so bars compare across
  sheets. The preview keeps the Task column at `10rem` whatever
  `--ghost-gantt-task-width` your page sets; to print a wider one, change
  `taskWidth` and the 37rem in `timelineWidth` together. If you pass
  [`columns`](#columns), put the sum of the widths there: Dates is 13rem,
  Dependencies 14rem and each of your own 8rem. In a chart below 60rem, such as
  one on portrait paper, Dates is 9rem and Dependencies 8.375rem. Below 1rem a day,
  the preview hides the day numbers.
- **Pages.** Each page sets `--ghost-gantt-window-start` and
  `--ghost-gantt-window-rows` from the number of rows that fit under its
  caption and header. Rows print 3.25rem tall, or at the
  `--ghost-gantt-row-height` your CSS sets on the chart; the preview reads
  that height from a printed row, so its windows match. The printed pages
  live in a container teleported to `<body>` and shown only in print. The
  container repeats the chart's nearest theme host (its `ghost-theme` class
  or `data-ghost-theme`, and the density and mode), so a local theme host
  still supplies the tokens; while the preview
  is open, its stylesheet hides everything else on `<body>` and sets the
  `@page` size. Never render the pages inside a dialog or drawer: the theme
  print defaults hide those.
- **Paper.** Browsers that ignore the `@page` size (Safari) or shrink to fit
  (Firefox) take the paper and orientation from the print dialog, so tell the
  reader to choose landscape and the same paper there.

A cap on the chart's height applies in print too, because your rules win over
the recipe. Scope it to `@media screen`, as the example does, or rows past the
cap are cut. The full contract is the
[print amendment](/specs/gantt#gantt-print-amendment).

## Keyboard {#keyboard}

The rows are one `Tab` stop, and the divider is the next one. Rows are the focus unit;
cells are not focused separately.

| Key                     | Action                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `Tab` / `Shift+Tab`     | Enter the chart on the remembered row (the first row the first time), or leave it.               |
| `ArrowDown` / `ArrowUp` | Next or previous visible row. No wrap.                                                           |
| `Home` / `End`          | First or last visible row. `Ctrl+Home` and `Ctrl+End` do the same.                               |
| `PageDown` / `PageUp`   | Move by the number of fully visible rows.                                                        |
| `ArrowRight`            | Expand a collapsed parent, or move to the first child of an expanded one.                        |
| `ArrowLeft`             | Collapse an expanded parent, or move from a child to its parent.                                 |
| `Enter` / `F2`          | Open Edit dates on an editable row.                                                              |
| `Space`                 | Select or toggle the row when [selection](#selection) is on.                                     |
| `Alt` + `+` / `-`       | [Zoom](#zoom) in or out, with the date in the middle in place. Also on the divider.              |
| `Alt` + `0`             | Zoom until all tasks fit.                                                                        |
| `Escape`                | Cancel a drag, or close Edit dates without saving. Otherwise not handled, so a dialog may close. |

In right-to-left layouts `ArrowRight` and `ArrowLeft` swap. Pass `dir`, or let
the chart read the root's computed direction when a key is pressed.

On the [divider](#split):

| Key                        | Action                                                                |
| -------------------------- | --------------------------------------------------------------------- |
| `ArrowLeft` / `ArrowRight` | Move the line left or right by 5 percent, in both text directions.    |
| `Home` / `End`             | Only the chart, or only the table.                                    |
| `Enter`                    | To the nearest end, and from an end back to the last width with both. |
| `Escape`                   | Cancel a drag.                                                        |

## Accessibility {#accessibility}

- Name the chart with `aria-label` or `aria-labelledby`. Development builds
  warn when neither is present.
- The chart is a `treegrid`. Each row has its level, position, expanded state,
  and selected state (when selection is on). Its name is its title and dates ("Build,
  June 4 to June 6, 3 days"), and its description is its working days, progress
  and baseline, its dependencies and any error.
- The timeline (bars, milestones, connectors, the today marker, and the day
  labels) is `aria-hidden`: every fact it shows is also in the Dates and
  Dependencies text.
- The divider is a `separator` named "Table width". Its value is the width of the table in
  percent, and at the ends it says "Only the chart" or "Only the table".
- A dependency names the other task and its state: "(hidden in Release)" when
  it is inside a collapsed parent, "(not scheduled)", or "a missing task, qa,
  … (finish-to-start; not in this schedule)" when it is not in `tasks`.
- One polite status element after the chart carries every announcement: an
  accepted request, a new rejection, a refreshed dialog, a drag canceled by
  your update, a removed row that had focus, and your own `announce()`
  messages. Emitting a request is not announced, and neither is a drag you
  cancel yourself with `Escape`.
- When the focused row's task is removed, focus moves to the next visible row,
  else the previous one, else the empty chart, and "Design is no longer shown."
  is announced. When focus is outside the chart, updates never move it.
- The table and the timeline scroll together, in a `region` with the chart's name around
  them. It is no `Tab` stop: moving between rows scrolls it. On narrow screens the timeline
  scrolls inside the chart, not the page. A `<section>` of yours around the chart needs another
  name, because two regions with one name can't be told apart.

Every string the chart renders or announces comes from `messages`, so pass
overrides to localize them. Set `locale` for date text.

The row's Edit dates button shows `messages.editDatesButtonLabel` ("Edit
dates") and takes its accessible name, such as "Edit dates for Build", from
`messages.editDatesButton`. Start the name with the visible text so
speech-input users can activate the button by what they see.

## Styling {#styling}

### Theme recipe {#theme-recipe}

Apps that use `@ghostvue/themes` import the Gantt recipe once, next to their
palette and the shared base (or `default.css`), and put the chart inside a
theme scope: `.ghost-theme` on the app, or a `.ghost-themed-scope` wrapper as in
the release plan above.

```ts
// main.ts
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/recipes/gantt.css'
```

The Gantt recipe styles only the chart. Its **Edit dates** button, the editor
dialog and its date pickers are themed by their own recipes, which
`default.css` already includes. The Gantt recipe only turns each row's Edit
dates and the editor's Cancel into neutral outline buttons, through the button recipe's
`--ghost-button-*` input properties, so your own value for them wins and
Save stays solid. With a palette plus `base.css` instead, import
those recipes too:

```ts
// main.ts
import '@ghostvue/themes/calm.css'
import '@ghostvue/themes/base.css'
import '@ghostvue/themes/recipes/button.css'
import '@ghostvue/themes/recipes/dialog.css'
import '@ghostvue/themes/recipes/date-picker.css'
import '@ghostvue/themes/recipes/calendar.css'
import '@ghostvue/themes/recipes/gantt.css'
```

The recipe is opt-in: neither `default.css` nor any import from
`@ghostvue/themes` loads it, so a chart you already style keeps its look until
you add the import. Outside a theme scope it does nothing.

A feature with marks of its own has a recipe of its own, so an app without it loads none of its
rules: `recipes/gantt-planning.css` is for [planning](#live-planning). `recipes/gantt-all.css`
takes the place of all of them, and of `gantt.css`.

In 0.9.0 and earlier, import it after
`@ghostvue/themes/default.css`. Later versions take [any order](../themes/default.md#opt-in-recipe-order).

- **Look.** Colors come from semantic tokens, so light and dark modes and every
  palette apply. Spacing, radii, row height, and day width follow the density
  (`data-ghost-density`).
- **Geometry.** Set `--ghost-gantt-day-width` and `--ghost-gantt-row-height` on
  the chart or any ancestor to change the size; the recipe only reads them,
  with a default by density and [time scale](#time-scale). After a [zoom](#zoom) the width of a day is that of the zoom. Rows have a fixed height with room for
  two lines of text. Longer titles, dates, dependencies and error messages end
  with an ellipsis, and screen readers still read all of them. Raise the row
  height to show more lines. In the `task` slot, put a long title in
  `<span dir="auto">` to end it the same way.
- **Task column.** Set `--ghost-gantt-task-width` to a CSS length, such as
  `16rem`, on the chart or any ancestor when long titles wrap. The default is
  `10rem`, or `8rem` in a narrow chart (below 40rem). A narrow chart also
  uses your width, but never more than half its own width (or `8rem`, if that
  is larger), so the timeline stays in view on a phone.
- **Your own columns.** Set `--ghost-gantt-column-width` the same way for the
  [columns](#columns) that your app fills. The default is `8rem`.
- **States.** Selected rows, the bar being dragged, rejected edits, bars
  clipped by `range`, dependencies on missing tasks, milestones, parent rows,
  the today line, non-working days, progress, baselines and focused rows each
  have a treatment that does not rely on color alone, including under forced colors. Drop transitions stop under
  reduced motion.
- **Edit dates.** With a mouse, the button covers the end of the Dates cell
  while its row is hovered or has the focus. On a touch screen it always
  shows, on a line of its own, so rows are taller there. Screen readers find
  it at all times.
- **Height.** Set a `max-block-size` on the chart, and the rows scroll under their header.
- **Narrow charts.** The root is an inline-size container. Below 60rem the
  Dates and Dependencies columns are narrower, to leave room for the timeline. Below 40rem
  the table is as wide as the Task column at first. The [divider](#split) brings the other
  columns into view, and screen readers read them in any case. In a flex or grid layout, give the chart a width (for example
  `inline-size: 100%`), because a size container does not grow to fit its
  content.
- **Built-in controls.** Edit dates, Save and Cancel and the editor dialog use
  the button and dialog recipes (see below), so the Gantt recipe does not
  restyle them. The editor is themed when the theme host is on `<html>` or
  `<body>`, or when `portalTo` names an element inside a theme scope.
- **Print.** Under `@media print` the chart stops scrolling, nothing is
  sticky, controls are hidden, fills always print and rows are two text lines
  tall unless you set a row height. See [Print a timeline](#print).
- **Overrides.** Every rule is in the `ghostvue-theme` layer with zero
  specificity, so any rule of yours wins, even a single class selector.

### Mark tasks for your CSS {#task-attrs}

`taskAttrs` returns a `class` and `data-*` attributes for a task. They go on
the task's row in the table and on its lane in the timeline, so CSS can style
both by what your app knows about it, such as a status or a critical path that
your server calculates:

```vue
<GhostGantt
  :task-attrs="(task) => ({ 'data-critical': criticalIds.has(task.id) })"
/>
```

```css
[data-critical] [data-part='bar'] {
  outline: 2px solid var(--my-critical-color);
}
```

A rule for `[data-critical]` alone paints the row and the lane. Add
`[data-part='row']` or `[data-part='lane']` to mean one of them.

Color and outlines are not read aloud, so also write the fact as text, for
example "Build, critical" in the `task` slot, which names the row.

A string or number is written as text, `true` as an empty attribute, and
`false`, `null` and `undefined` leave the attribute out. The function runs for
each visible row on every render, on the server too, so keep it pure. Only
`class` and your own `data-*` names are accepted. Everything else is dropped
with a warning in development: `style`, `id`, `role`, `aria-*`, listeners, the
`data-*` attributes in the table [below](#styling-hooks), and every name that
starts with `data-ghost-` or `data-gantt-`.

### Styling hooks {#styling-hooks}

Apps without `@ghostvue/themes`, or that want their own look, style the chart
through these hooks. The [Edit dates example](#edit-request) carries a complete
consumer stylesheet to copy.

One element scrolls, and both sides of the chart are in it:

```text
root                 [data-ghost-gantt]
└─ view              scrolls, role="region"
   └─ body           as wide as both sides
      ├─ treegrid    the table: a header, and a row for each task
      ├─ divider
      └─ timeline
         ├─ header   months and days
         └─ plot     as wide as the days
            ├─ grid  non-working days, unit lines, today
            ├─ links connectors
            └─ bars  a lane for each row, with its bar
```

- **Rows and lanes are apart,** so give both the same fixed height. They have the same state
  attributes, such as `data-kind`, `data-level`, `data-expanded`, `data-selected`,
  `data-editable` and `data-invalid`, and what [`taskAttrs`](#task-attrs) returns.
- **An empty chart** has `data-empty` on the treegrid. Use it instead of `:has()`, which
  costs time for each row that is added.
- **Hover and focus** reach only one of them, so the chart marks both with
  `data-gantt-hover` and `data-gantt-focus`.
- **The view** needs `overflow: auto`, and the body `inline-size: max-content` and
  `display: flex`. The table stays in view with `position: sticky` and
  `inset-inline-start: 0`, and the divider with an inset of `--ghost-gantt-table-width`.
- **The plot** needs the width of `--ghost-gantt-range-days` days. The chart measures it to
  find the day under the pointer.
- **At an end** of the divider, the root has `data-gantt-split` with `chart` or `table`.

The [table below](#every-hook) has every part, state and property. The bar or marker
being dragged has `data-state="previewing"`; a dependency line whose other task is
missing has `data-dangling`, and a connector has the type of its link in `data-type`. While a
link is drawn, the row that it would join has `data-link-target`, `start` or `finish`.

Edges are empty elements inside the bar. Give each one at least a 24×24 pixel
target, and place them outside bars too narrow to hold both edges and a body.
Editable bars carry inline `touch-action`, `user-select`, and callout styles
that make dragging work; they are behavior, not theming hooks, so do not
override them. The same goes for the inline `touch-action` of a table that is
wider than its side.

Link handles are empty elements after the bar, with its offset and days. Place them beside
the bar and its edges, also at 24×24 pixels, and show them on hover and focus, or always
where the pointer is coarse.

#### Positions {#positions}

Positions are integer day offsets in custom properties, never pixels:

- Bars, baselines, non-working runs and header labels: `--ghost-gantt-offset`
  (day columns from `range.start`) and `--ghost-gantt-days`.
- Progress: `--ghost-gantt-progress`, the filled share of the visible bar from 0 to 1.
- Milestones, the today marker and unit lines: `--ghost-gantt-offset`.
- The view: `--ghost-gantt-range-days`, and `--ghost-gantt-split` while the
  [divider](#split) has a number.
- The timeline: `--ghost-gantt-rows`, the number of rows.
- The treegrid, with [`columns`](#columns): `--ghost-gantt-columns`, the number of your own
  columns, and `--ghost-gantt-dependencies`, which is `0` while Dependencies is out of view.
- Connectors: `--ghost-gantt-from-day`, `--ghost-gantt-from-row`,
  `--ghost-gantt-to-day`, and `--ghost-gantt-to-row`. The `link-preview` line has the
  same four, with fractions for the end that follows the pointer.

The header and the plot are as wide as all days together. What is in them is placed by its
share of the range, so that a [zoom](#zoom) changes two elements and not every bar:

```css
.plan [data-part='timeline'] > * {
  inline-size: calc(
    var(--ghost-gantt-range-days) * var(--ghost-gantt-day-width)
  );
}
.plan [data-part='bar'] {
  inline-size: calc(
    var(--ghost-gantt-days) / var(--ghost-gantt-range-days) * 100%
  );
  inset-inline-start: calc(
    var(--ghost-gantt-offset) / var(--ghost-gantt-range-days) * 100%
  );
}
```

You can also multiply the offsets by `--ghost-gantt-day-width`. After a zoom the chart sets
it on the timeline, unless it has the [recipe](#theme-recipe), which uses shares. Multiply
rows by your own `--ghost-gantt-row-height`.

- **Other units.** A zoom changes what the header counts, and not `data-time-scale`. Use
  `data-gantt-unit` on the timeline for rules about the labels or lines.
- **Lines of days.** In the day scale a stylesheet draws them as a repeated background. After
  a zoom the chart renders a `unit-line` for each, because a repeated background drifts when
  a day has a fraction of a pixel.
- **Labels of months and years.** The text is in a `data-gantt-label` inside its cell. Make
  it sticky, and it stays beside the table until its cell ends.

The recipe also reads two row window properties, in print only. Set them on
the chart or an ancestor to print a slice of the display rows under the
chart's header; the [print preview](#print) sets them on each page:

- `--ghost-gantt-window-start`: zero-based index of the first display row on
  the page (default `0`).
- `--ghost-gantt-window-rows`: number of display rows on the page. Unset, every
  row prints. The Edit dates dialog is portaled to the body, or to `portalTo`;
  style it through `[data-ghost-gantt-editor]`.

The Edit dates, Save and Cancel buttons and the editor dialog carry the
classes of their standalone themed components, so a theme scope styles them
without consumer CSS: Edit dates is a small neutral button, Save the default
button and Cancel a neutral one. The dialog is portaled to the body, so the
recipes reach it when the theme host is on `<html>` or `<body>`. In a nested
theme, pass `portalTo` an element inside it.

#### Every hook {#every-hook}

<!-- @generated docs-api:styling/ghost-gantt begin -->

<!-- Source: styling in packages/vue/manifests/ghost-gantt.manifest.json, packages/vue/manifests/ghost-gantt-bars.manifest.json, packages/vue/manifests/ghost-gantt-divider.manifest.json, packages/vue/manifests/ghost-gantt-editor.manifest.json, packages/vue/manifests/ghost-gantt-grid.manifest.json, packages/vue/manifests/ghost-gantt-links.manifest.json, packages/vue/manifests/ghost-gantt-root.manifest.json, packages/vue/manifests/ghost-gantt-table.manifest.json, packages/vue/manifests/ghost-gantt-timeline.manifest.json, packages/vue/manifests/ghost-gantt-view.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component            | Hook                                                                                                                                              | Description                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostGanttBars`     | `data-part="bars"`                                                                                                                                | In the plot: a lane for each mounted row, in the order of the rows.                                                                                                                                                                                                                                      |
| `GhostGanttBars`     | `data-part="lane"`                                                                                                                                | The timeline of one row. It has the height of its row, the same data-* states, and the class and data-* attributes from taskAttrs. In the lane of an editable task without dates, dragging draws the first dates, while a day is at least 6px wide.                                                      |
| `GhostGanttBars`     | `data-part="baseline"`                                                                                                                            | In the lane, before the bar: the task's baseline dates, with data-kind, positioned like a bar or milestone. Takes no pointer events.                                                                                                                                                                     |
| `GhostGanttBars`     | `data-part="bar"`                                                                                                                                 | A span's bar, positioned by --ghost-gantt-offset and --ghost-gantt-days. Holds the bar slot. On an editable task, pressing the body moves the task.                                                                                                                                                      |
| `GhostGanttBars`     | `data-part="progress"`                                                                                                                            | Inside a span's bar, under the bar slot: the finished share, as --ghost-gantt-progress of the bar's inline size. Absent without progress and at 0. Takes no pointer events.                                                                                                                              |
| `GhostGanttBars`     | `data-part="start-edge"`                                                                                                                          | Resize target for an editable span's start, inside its bar. Absent on milestones, read-only tasks, and a start clipped by range. Give it at least a 24×24 CSS pixel target.                                                                                                                              |
| `GhostGanttBars`     | `data-part="finish-edge"`                                                                                                                         | Resize target for an editable span's finish, inside its bar. Absent on milestones, read-only tasks, and a finish clipped by range. Give it at least a 24×24 CSS pixel target.                                                                                                                            |
| `GhostGanttBars`     | `data-part="milestone"`                                                                                                                           | A milestone marker, positioned by --ghost-gantt-offset (the day column of its date). On an editable task, pressing it moves the milestone.                                                                                                                                                               |
| `GhostGanttBars`     | `data-part="link-start"`                                                                                                                          | While links can be drawn: the handle in the lane from which a link from the task's start is drawn. Positioned like the bar or milestone it belongs to, with the same data-kind. Place it beside that bar, clear of the edge targets, at 24×24 CSS pixels or more. Absent on a start that range cuts off. |
| `GhostGanttBars`     | `data-part="link-finish"`                                                                                                                         | While links can be drawn: the same handle for a link from the task's finish. Absent on a finish that range cuts off.                                                                                                                                                                                     |
| `GhostGanttBars`     | `data-part="float"`                                                                                                                               | With planning and showFloat: in the lane, how far the task can slip, from the day after its bar. Positioned like a bar.                                                                                                                                                                                  |
| `GhostGanttBars`     | `data-part="deadline"`                                                                                                                            | With planning: in the lane, a marker at the end of the deadline's day, positioned by --ghost-gantt-offset.                                                                                                                                                                                               |
| `GhostGanttBars`     | `data-part="constraint"`                                                                                                                          | With planning: in the lane, a marker for each limit of the task, before the first or after the last day that it allows. Its data-kind names the limit.                                                                                                                                                   |
| `GhostGanttBars`     | `data-state="previewing"`                                                                                                                         | Applied on data-state of the bar or milestone of an active drag: it is drawn at the preview dates, and the row's Dates text shows them. Removed on release or cancellation.                                                                                                                              |
| `GhostGanttBars`     | `data-kind`: `span`, `milestone`, `unscheduled`, `start-no-earlier-than`, `start-no-later-than`, `finish-no-earlier-than`, `finish-no-later-than` | On rows, lanes, bars, milestones, and baselines: the schedule kind that renders. On constraint: the limit.                                                                                                                                                                                               |
| `GhostGanttBars`     | `data-level`: `1`, `2`, `3`                                                                                                                       | On rows and lanes: the 1-based hierarchy level (any positive integer).                                                                                                                                                                                                                                   |
| `GhostGanttBars`     | `data-expanded` (presence)                                                                                                                        | Present on expanded parent rows, their lanes and their toggle.                                                                                                                                                                                                                                           |
| `GhostGanttBars`     | `data-selected` (presence)                                                                                                                        | Present on selected rows and their lanes, with selected or defaultSelected.                                                                                                                                                                                                                              |
| `GhostGanttBars`     | `data-editable` (presence)                                                                                                                        | Present on editable rows, lanes, bars, and milestones.                                                                                                                                                                                                                                                   |
| `GhostGanttBars`     | `data-invalid` (presence)                                                                                                                         | Present on rows and lanes with a taskErrors entry.                                                                                                                                                                                                                                                       |
| `GhostGanttBars`     | `data-gantt-pending` (presence)                                                                                                                   | Present on rows and lanes with a change that requestChange has not answered yet.                                                                                                                                                                                                                         |
| `GhostGanttBars`     | `data-gantt-critical` (presence)                                                                                                                  | With planning and showCritical: on rows and lanes of critical tasks.                                                                                                                                                                                                                                     |
| `GhostGanttBars`     | `data-gantt-noncritical` (presence)                                                                                                               | With planning and showCritical: on the other rows and lanes, to make them quieter.                                                                                                                                                                                                                       |
| `GhostGanttBars`     | `data-gantt-late` (presence)                                                                                                                      | With planning: on rows and lanes of tasks that end after their deadline.                                                                                                                                                                                                                                 |
| `GhostGanttBars`     | `data-gantt-conflict` (presence)                                                                                                                  | With planning: on rows and lanes of tasks whose dates break a link or a limit, or that wait for each other.                                                                                                                                                                                              |
| `GhostGanttBars`     | `data-gantt-manual` (presence)                                                                                                                    | With planning: on rows and lanes of tasks that it does not move.                                                                                                                                                                                                                                         |
| `GhostGanttBars`     | `data-gantt-hover` (presence)                                                                                                                     | Present on the row and the lane under the pointer, because :hover reaches only one of them.                                                                                                                                                                                                              |
| `GhostGanttBars`     | `data-gantt-focus` (presence)                                                                                                                     | Present on the row and the lane with visible keyboard focus, so that a ring can go around both.                                                                                                                                                                                                          |
| `GhostGanttBars`     | `data-clipped-start` (presence)                                                                                                                   | Present on a bar or baseline whose start is before range.start.                                                                                                                                                                                                                                          |
| `GhostGanttBars`     | `data-clipped-finish` (presence)                                                                                                                  | Present on a bar, baseline or float whose finish is after range.finish.                                                                                                                                                                                                                                  |
| `GhostGanttBars`     | `data-link-target`: `start`, `finish`                                                                                                             | On the row and lane under the pointer while a link is drawn: the end of its task that the link would join.                                                                                                                                                                                               |
| `GhostGanttBars`     | `data-virtual-spacer` (presence)                                                                                                                  | With rowWindow: on the hidden elements in the place of rows and lanes that are not mounted. Mounted ones are in plain elements without attributes, so select them without `>`. Do not size or space any of these.                                                                                        |
| `GhostGanttBars`     | `--ghost-gantt-offset`                                                                                                                            | Set on bars, milestones, link handles, baselines, float, deadlines, constraints, non-working runs, the today marker, unit lines, and header labels: day columns from range.start.                                                                                                                        |
| `GhostGanttBars`     | `--ghost-gantt-days`                                                                                                                              | Set on bars, their link handles, baselines, float, non-working runs and header labels: visible day columns.                                                                                                                                                                                              |
| `GhostGanttBars`     | `--ghost-gantt-progress`                                                                                                                          | Set on the progress part: the filled share of the visible bar, from 0 to 1.                                                                                                                                                                                                                              |
| `GhostGanttDivider`  | `data-part="divider"`                                                                                                                             | The line between table and timeline, a focusable role="separator". Give it a target of at least 24×24 CSS pixels.                                                                                                                                                                                        |
| `GhostGanttDivider`  | `data-dragging` (presence)                                                                                                                        | Present on the divider during a drag.                                                                                                                                                                                                                                                                    |
| `GhostGanttEditor`   | `data-part="editor-form"`                                                                                                                         | The form inside the Edit dates dialog.                                                                                                                                                                                                                                                                   |
| `GhostGanttEditor`   | `data-part="field"`                                                                                                                               | One date field in the editor, with its label, date picker, and field error.                                                                                                                                                                                                                              |
| `GhostGanttEditor`   | `data-part="field-error"`                                                                                                                         | A structural validation error on an editor field.                                                                                                                                                                                                                                                        |
| `GhostGanttEditor`   | `data-part="error"`                                                                                                                               | A visible taskErrors message in the editor.                                                                                                                                                                                                                                                              |
| `GhostGanttEditor`   | `data-part="editor-notice"`                                                                                                                       | Visible editorRefreshed notice in the editor after an external date change.                                                                                                                                                                                                                              |
| `GhostGanttEditor`   | `data-part="save"`                                                                                                                                | The editor's Save (submit) button. Carries the ghost-button class, so a theme scope styles it as the default button.                                                                                                                                                                                     |
| `GhostGanttEditor`   | `data-part="cancel"`                                                                                                                              | The editor's Cancel button. Carries the ghost-button class with data-tone="neutral", so a theme scope styles it.                                                                                                                                                                                         |
| `GhostGanttEditor`   | `data-ghost-gantt-editor` (presence)                                                                                                              | Present on the Edit dates dialog content, which is portaled to portalTo, the body by default.                                                                                                                                                                                                            |
| `GhostGanttEditor`   | `data-ghost-gantt-editor-overlay` (presence)                                                                                                      | Present on the Edit dates dialog overlay.                                                                                                                                                                                                                                                                |
| `GhostGanttGrid`     | `data-part="grid"`                                                                                                                                | In the plot, under everything else: non-working days, lines of units and the today marker. In the day scale it has no per-day elements until someone zooms; draw those lines as a background.                                                                                                            |
| `GhostGanttGrid`     | `data-part="non-working"`                                                                                                                         | While a day is at least 6px wide: one element for each run of days near the view that isNonWorkingDay names, behind the bars, positioned by --ghost-gantt-offset and --ghost-gantt-days. Takes no pointer events.                                                                                        |
| `GhostGanttGrid`     | `data-part="unit-line"`                                                                                                                           | One line for each lower header label, behind the bars, positioned by --ghost-gantt-offset. Absent in the day scale until someone zooms, because a stylesheet can repeat the lines of days.                                                                                                               |
| `GhostGanttGrid`     | `data-part="today"`                                                                                                                               | The today marker, positioned by --ghost-gantt-offset.                                                                                                                                                                                                                                                    |
| `GhostGanttGrid`     | `--ghost-gantt-offset`                                                                                                                            | Set on bars, milestones, link handles, baselines, float, deadlines, constraints, non-working runs, the today marker, unit lines, and header labels: day columns from range.start.                                                                                                                        |
| `GhostGanttGrid`     | `--ghost-gantt-days`                                                                                                                              | Set on bars, their link handles, baselines, float, non-working runs and header labels: visible day columns.                                                                                                                                                                                              |
| `GhostGanttLinks`    | `data-part="links"`                                                                                                                               | In the plot: the connectors, and the line that is being drawn.                                                                                                                                                                                                                                           |
| `GhostGanttLinks`    | `data-part="connector"`                                                                                                                           | A connector between the linked edges of two visible, scheduled tasks, positioned by its from/to day and row custom properties.                                                                                                                                                                           |
| `GhostGanttLinks`    | `data-part="link-preview"`                                                                                                                        | The line from the pressed handle to the pointer while a link is drawn, positioned like a connector. Its to-day and to-row are fractions that follow the pointer.                                                                                                                                         |
| `GhostGanttLinks`    | `data-type`: `finish-to-start`, `start-to-start`, `finish-to-finish`, `start-to-finish`                                                           | On connectors: the dependency's type.                                                                                                                                                                                                                                                                    |
| `GhostGanttLinks`    | `data-gantt-pending` (presence)                                                                                                                   | Present on a new connector that requestChange has not answered yet.                                                                                                                                                                                                                                      |
| `GhostGanttLinks`    | `data-gantt-critical` (presence)                                                                                                                  | With planning and showCritical: on connectors between critical tasks.                                                                                                                                                                                                                                    |
| `GhostGanttLinks`    | `data-gantt-noncritical` (presence)                                                                                                               | With planning and showCritical: on the other connectors.                                                                                                                                                                                                                                                 |
| `GhostGanttLinks`    | `data-gantt-conflict` (presence)                                                                                                                  | With planning: on connectors of links that the dates break, and of links in a circle.                                                                                                                                                                                                                    |
| `GhostGanttLinks`    | `--ghost-gantt-from-day`                                                                                                                          | Set on connectors and link-preview: the predecessor's linked edge (or marker centre) in day columns.                                                                                                                                                                                                     |
| `GhostGanttLinks`    | `--ghost-gantt-from-row`                                                                                                                          | Set on connectors and link-preview: the predecessor's visible row index.                                                                                                                                                                                                                                 |
| `GhostGanttLinks`    | `--ghost-gantt-to-day`                                                                                                                            | Set on connectors: the successor's linked edge (or marker centre) in day columns. On link-preview: the pointer, as a fraction.                                                                                                                                                                           |
| `GhostGanttLinks`    | `--ghost-gantt-to-row`                                                                                                                            | Set on connectors: the successor's visible row index. On link-preview: the pointer, as a fraction, where a whole number is the middle of a row.                                                                                                                                                          |
| `GhostGanttRoot`     | `data-part="root"`                                                                                                                                | Outer element of the whole chart. Consumer class and style land here, and a max-block-size on it limits the height of the view.                                                                                                                                                                          |
| `GhostGanttRoot`     | `data-part="status"`                                                                                                                              | Visually hidden polite status element after the treegrid that carries every announcement.                                                                                                                                                                                                                |
| `GhostGanttRoot`     | `data-time-scale`: `day`, `week`, `month`, `quarter`                                                                                              | On the root: the timeScale. A stylesheet picks its day width by it. A zoom does not change it; see data-gantt-unit.                                                                                                                                                                                      |
| `GhostGanttRoot`     | `data-gantt-split`: `chart`, `table`                                                                                                              | On the root while only one side is in view. Absent with both.                                                                                                                                                                                                                                            |
| `GhostGanttRoot`     | `data-gantt-pending` (presence)                                                                                                                   | On the root while requestChange has not answered yet. No other change can start.                                                                                                                                                                                                                         |
| `GhostGanttRoot`     | `--ghost-gantt-day-width`                                                                                                                         | Set by your stylesheet: the width of one day column until someone zooms.                                                                                                                                                                                                                                 |
| `GhostGanttRoot`     | `--ghost-gantt-row-height`                                                                                                                        | Set by your stylesheet: the height of one row, used to place connectors.                                                                                                                                                                                                                                 |
| `GhostGanttRoot`     | `--ghost-gantt-task-width`                                                                                                                        | Set by your stylesheet: the width of the Task column, as a CSS length. Read by the Gantt recipe; 10rem when unset, or 8rem in a narrow chart, which also caps your width at half its own.                                                                                                                |
| `GhostGanttRoot`     | `--ghost-gantt-column-width`                                                                                                                      | Set by your stylesheet: the width of each application column, as a CSS length. Read by the Gantt recipe; 8rem when unset.                                                                                                                                                                                |
| `GhostGanttRoot`     | `--ghost-gantt-window-start`                                                                                                                      | Set by your page when it prints one chart on several sheets: the zero-based index of the first row on this sheet. Read by the Gantt recipe in print only; 0 when unset.                                                                                                                                  |
| `GhostGanttRoot`     | `--ghost-gantt-window-rows`                                                                                                                       | Set by your page when it prints one chart on several sheets: the number of rows on this sheet. Read by the Gantt recipe in print only; every row prints when it is unset.                                                                                                                                |
| `GhostGanttTable`    | `data-part="treegrid"`                                                                                                                            | The table: the named role="treegrid" element with all text of the chart. A stylesheet keeps it at the start of the view while the timeline scrolls. Every other fallthrough attribute lands here.                                                                                                        |
| `GhostGanttTable`    | `data-part="header"`                                                                                                                              | The column header row of the table, and the aria-hidden header of the timeline with the labels of months and days.                                                                                                                                                                                       |
| `GhostGanttTable`    | `data-part="row"`                                                                                                                                 | A task row (role="row") and the roving focus target. It also carries the class and data-* attributes from taskAttrs.                                                                                                                                                                                     |
| `GhostGanttTable`    | `data-part="title"`                                                                                                                               | The Task cell (role="rowheader") and its column header. Holds the task slot.                                                                                                                                                                                                                             |
| `GhostGanttTable`    | `data-part="toggle"`                                                                                                                              | Pointer-only, aria-hidden expand and collapse control in a parent row's Task cell.                                                                                                                                                                                                                       |
| `GhostGanttTable`    | `data-part="dates"`                                                                                                                               | The Dates cell: dates text, the Edit dates button, and any error.                                                                                                                                                                                                                                        |
| `GhostGanttTable`    | `data-part="details"`                                                                                                                             | In the Dates cell: working days, progress and baseline as text, read first in the row's description. Absent for a task that has none of them. Hide it visually, or give rows room for it.                                                                                                                |
| `GhostGanttTable`    | `data-part="edit-button"`                                                                                                                         | Native Edit dates button (tabindex="-1") in an editable row's Dates cell. Keyboard users press Enter or F2 on the row. Carries the ghost-button class with data-tone="neutral" and data-size="sm", so a theme scope styles it.                                                                           |
| `GhostGanttTable`    | `data-part="dependencies"`                                                                                                                        | The Dependencies cell, which describes the row, and its column header. When columns leaves it out, both come last and are visually hidden.                                                                                                                                                               |
| `GhostGanttTable`    | `data-part="cell"`                                                                                                                                | A cell of an application column from columns, and its column header, with data-column-id. Holds the cell slot.                                                                                                                                                                                           |
| `GhostGanttTable`    | `data-part="error"`                                                                                                                               | A visible taskErrors message in the row's Dates cell.                                                                                                                                                                                                                                                    |
| `GhostGanttTable`    | `data-part="empty"`                                                                                                                               | The cell holding the empty slot when there are no tasks.                                                                                                                                                                                                                                                 |
| `GhostGanttTable`    | `data-part="table-scrollbar"`                                                                                                                     | Below the table while its columns are wider than its side of the chart: a scrollbar that moves every column but Task. aria-hidden and no Tab stop, because focus brings a cell into view.                                                                                                                |
| `GhostGanttTable`    | `data-kind`: `span`, `milestone`, `unscheduled`                                                                                                   | On rows, lanes, bars, milestones, and baselines: the schedule kind that renders.                                                                                                                                                                                                                         |
| `GhostGanttTable`    | `data-level`: `1`, `2`, `3`                                                                                                                       | On rows and lanes: the 1-based hierarchy level (any positive integer).                                                                                                                                                                                                                                   |
| `GhostGanttTable`    | `data-expanded` (presence)                                                                                                                        | Present on expanded parent rows, their lanes and their toggle.                                                                                                                                                                                                                                           |
| `GhostGanttTable`    | `data-selected` (presence)                                                                                                                        | Present on selected rows and their lanes, with selected or defaultSelected.                                                                                                                                                                                                                              |
| `GhostGanttTable`    | `data-editable` (presence)                                                                                                                        | Present on editable rows, lanes, bars, and milestones.                                                                                                                                                                                                                                                   |
| `GhostGanttTable`    | `data-invalid` (presence)                                                                                                                         | Present on rows and lanes with a taskErrors entry.                                                                                                                                                                                                                                                       |
| `GhostGanttTable`    | `data-gantt-pending` (presence)                                                                                                                   | Present on rows and lanes with a change that requestChange has not answered yet.                                                                                                                                                                                                                         |
| `GhostGanttTable`    | `data-gantt-critical` (presence)                                                                                                                  | With planning and showCritical: on rows and lanes of critical tasks.                                                                                                                                                                                                                                     |
| `GhostGanttTable`    | `data-gantt-noncritical` (presence)                                                                                                               | With planning and showCritical: on the other rows and lanes, to make them quieter.                                                                                                                                                                                                                       |
| `GhostGanttTable`    | `data-gantt-late` (presence)                                                                                                                      | With planning: on rows and lanes of tasks that end after their deadline.                                                                                                                                                                                                                                 |
| `GhostGanttTable`    | `data-gantt-conflict` (presence)                                                                                                                  | With planning: on rows and lanes of tasks whose dates break a link or a limit, or that wait for each other.                                                                                                                                                                                              |
| `GhostGanttTable`    | `data-gantt-manual` (presence)                                                                                                                    | With planning: on rows and lanes of tasks that it does not move.                                                                                                                                                                                                                                         |
| `GhostGanttTable`    | `data-gantt-hover` (presence)                                                                                                                     | Present on the row and the lane under the pointer, because :hover reaches only one of them.                                                                                                                                                                                                              |
| `GhostGanttTable`    | `data-gantt-focus` (presence)                                                                                                                     | Present on the row and the lane with visible keyboard focus, so that a ring can go around both.                                                                                                                                                                                                          |
| `GhostGanttTable`    | `data-dangling` (presence)                                                                                                                        | Present on a dependency line whose other task is not in tasks.                                                                                                                                                                                                                                           |
| `GhostGanttTable`    | `data-column-id` (presence)                                                                                                                       | On a cell and column header of an application column: the column's id.                                                                                                                                                                                                                                   |
| `GhostGanttTable`    | `data-link-target`: `start`, `finish`                                                                                                             | On the row and lane under the pointer while a link is drawn: the end of its task that the link would join.                                                                                                                                                                                               |
| `GhostGanttTable`    | `data-empty` (presence)                                                                                                                           | On the treegrid while the chart has no tasks.                                                                                                                                                                                                                                                            |
| `GhostGanttTable`    | `data-virtual-spacer` (presence)                                                                                                                  | With rowWindow: on the hidden elements in the place of rows and lanes that are not mounted. Mounted ones are in plain elements without attributes, so select them without `>`. Do not size or space any of these.                                                                                        |
| `GhostGanttTable`    | `--ghost-gantt-table-offset`                                                                                                                      | Set on the treegrid: how far the columns beside Task are scrolled, as a length to move them by.                                                                                                                                                                                                          |
| `GhostGanttTable`    | `--ghost-gantt-columns`                                                                                                                           | Set on the treegrid when there are application columns: how many.                                                                                                                                                                                                                                        |
| `GhostGanttTable`    | `--ghost-gantt-dependencies`                                                                                                                      | Set to 0 on the treegrid when columns leaves out Dependencies. Unset otherwise, so read it with a fallback of 1.                                                                                                                                                                                         |
| `GhostGanttTimeline` | `data-part="timeline"`                                                                                                                            | The aria-hidden side with the days: its header, and the plot. It is not rendered when only the table is in view.                                                                                                                                                                                         |
| `GhostGanttTimeline` | `data-part="header"`                                                                                                                              | The column header row of the table, and the aria-hidden header of the timeline with the labels of months and days.                                                                                                                                                                                       |
| `GhostGanttTimeline` | `data-part="plot"`                                                                                                                                | In the timeline, below its header and as wide as the days of range. What is drawn on the days is in it, one part over the other.                                                                                                                                                                         |
| `GhostGanttTimeline` | `data-gantt-unit`: `day`, `week`, `month`, `quarter`, `year`                                                                                      | On the timeline: what the lower labels count. It follows a zoom, which data-time-scale does not.                                                                                                                                                                                                         |
| `GhostGanttTimeline` | `data-gantt-drag` (presence)                                                                                                                      | Present on the timeline while a day is wide enough to drag bars, at least 6px.                                                                                                                                                                                                                           |
| `GhostGanttTimeline` | `data-gantt-link-handles` (presence)                                                                                                              | Present on the timeline while it has handles for links. A stylesheet can leave room for the handles at both ends of the days.                                                                                                                                                                            |
| `GhostGanttTimeline` | `data-gantt-month` (presence)                                                                                                                     | Present on the upper labels in the timeline header: months, or years while the lower labels are months or quarters.                                                                                                                                                                                      |
| `GhostGanttTimeline` | `data-gantt-day` (presence)                                                                                                                       | Present on the lower labels in the timeline header: days, or the start of each week, months, quarters or years. Only those near the visible days are in the page.                                                                                                                                        |
| `GhostGanttTimeline` | `data-gantt-label` (presence)                                                                                                                     | Present on the text in a header label, so that a stylesheet can keep it in view while its month or year goes by.                                                                                                                                                                                         |
| `GhostGanttTimeline` | `data-gantt-fade`: `month`, `day`                                                                                                                 | On a copy of the upper or the lower labels for the moment in which a zoom changes their unit. It goes when its animations end, or at once without any.                                                                                                                                                   |
| `GhostGanttTimeline` | `--ghost-gantt-rows`                                                                                                                              | Set on the timeline: the number of visible rows.                                                                                                                                                                                                                                                         |
| `GhostGanttTimeline` | `--ghost-gantt-offset`                                                                                                                            | Set on bars, milestones, link handles, baselines, float, deadlines, constraints, non-working runs, the today marker, unit lines, and header labels: day columns from range.start.                                                                                                                        |
| `GhostGanttTimeline` | `--ghost-gantt-days`                                                                                                                              | Set on bars, their link handles, baselines, float, non-working runs and header labels: visible day columns.                                                                                                                                                                                              |
| `GhostGanttTimeline` | `--ghost-gantt-day-width`                                                                                                                         | Set on the timeline after a zoom, for stylesheets that multiply by it. Not with the Gantt recipe, which places by shares of the range.                                                                                                                                                                   |
| `GhostGanttView`     | `data-part="view"`                                                                                                                                | The one scroll surface, for the table and the timeline together: a region with the chart's name, and no Tab stop. Event listeners land here.                                                                                                                                                             |
| `GhostGanttView`     | `data-part="body"`                                                                                                                                | In the view, as wide as the table and the whole timeline. Both are beside each other in it.                                                                                                                                                                                                              |
| `GhostGanttView`     | `--ghost-gantt-range-days`                                                                                                                        | Set on the view: the number of day columns in range.                                                                                                                                                                                                                                                     |
| `GhostGanttView`     | `--ghost-gantt-split`                                                                                                                             | Set on the view: the share of the table in percent, as a number from 0 to 100. Unset while neither split, defaultSplit nor the divider has given one.                                                                                                                                                    |
| `GhostGanttView`     | `--ghost-gantt-table-width`                                                                                                                       | Set on the view: the width of the table in pixels, as measured. Place the divider with it. Unset on a server.                                                                                                                                                                                            |

The components on this page also set `[aria-expanded]`, `[aria-selected]`, `[aria-readonly]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-gantt end -->

## API

Inside a [config provider](./config-provider.md), an unset `locale` follows the provider,
and so do the target and direction of its overlays.

<!-- @generated docs-api:vue/ghost-gantt begin -->

<!-- Source: packages/vue/manifests/ghost-gantt.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                                                           | Default                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assignments`     | `readonly GanttAssignment[]`                                                   | `"[]"`                 | Who works on which task. Handed to the features and to `useGhostGantt`.                                                                                                                                                                                                                                                                                                                                                                         |
| `calendars`       | `readonly GanttCalendar[]`                                                     | `"[]"`                 | Working days of single tasks, which name one with `calendarId`. The chart counts the `duration` of such a task in its calendar.                                                                                                                                                                                                                                                                                                                 |
| `columns`         | `readonly ('dependencies' \| GanttColumn)[]`                                   | `"[\"dependencies\"]"` | The columns after Task and Dates, in order. `[]` shows none. Without `'dependencies'` that column is hidden from view, and still describes each row for screen readers.                                                                                                                                                                                                                                                                         |
| `defaultExpanded` | `'all' \| readonly string[]`                                                   | `"all"`                | Initial expanded parents when `expanded` is omitted.                                                                                                                                                                                                                                                                                                                                                                                            |
| `defaultSelected` | `readonly string[]`                                                            | —                      | Turns selection on without `selected` and sets the first selection. An empty array starts with none. Read once; no effect while `selected` is bound.                                                                                                                                                                                                                                                                                            |
| `defaultSplit`    | `number`                                                                       | —                      | First width of the table when `split` is omitted. Without it, the table is as wide as its columns, up to 60 percent, and in a narrow chart as wide as the Task column.                                                                                                                                                                                                                                                                          |
| `defaultZoom`     | `number`                                                                       | —                      | First width of a day in pixels when `zoom` is omitted.                                                                                                                                                                                                                                                                                                                                                                                          |
| `dependencies`    | `readonly GanttDependency[]`                                                   | `"[]"`                 | Links between tasks, rendered as supplied, including overlapping and dangling dependencies. A link whose `type` is unknown is left out.                                                                                                                                                                                                                                                                                                         |
| `dir`             | `GanttDirection` `'ltr' \| 'rtl'`                                              | —                      | Timeline and arrow direction. When omitted, read from the root's computed `direction` in the browser.                                                                                                                                                                                                                                                                                                                                           |
| `expanded`        | `readonly string[]`                                                            | —                      | Controlled expanded parent IDs (`v-model:expanded`). Omit for uncontrolled.                                                                                                                                                                                                                                                                                                                                                                     |
| `features`        | `readonly GanttFeature[]`                                                      | `"[]"`                 | What the chart can do besides showing tasks and their dates: pass what the composables of its features return, in any order. Read once, in the first render.                                                                                                                                                                                                                                                                                    |
| `isNonWorkingDay` | `((date: CalendarDate) => boolean)`                                            | —                      | Whether a date is not worked. The chart shades these days in the `day` and `week` scales and counts the others in each span's details; dragging and **Edit dates** still accept every date. Pure and synchronous, with the same answers on the server and in the browser. Define it once: a new function on each render is asked again each time.                                                                                               |
| `linkHandles`     | `boolean`                                                                      | —                      | Handles beside each bar and milestone, from which people draw a link to another task. Without a value they are there with `startDependency`, and with `requestChange` when the table has a column to write links in. With `true` and no such column, also offer a form that adds a link, for people who cannot drag.                                                                                                                            |
| `locale`          | `string`                                                                       | —                      | `Intl` locale for date text. Explicit so SSR and hydration format identically. When not set, the nearest `GhostConfigProvider` decides, then `'en-US'`.                                                                                                                                                                                                                                                                                         |
| `maxZoom`         | `number`                                                                       | `120`                  | The largest width of a day that a zoom can reach.                                                                                                                                                                                                                                                                                                                                                                                               |
| `messages`        | `Partial<GanttMessages>`                                                       | —                      | Overrides for labels, descriptions, and announcements.                                                                                                                                                                                                                                                                                                                                                                                          |
| `minZoom`         | `number`                                                                       | `0.2`                  | The smallest width of a day that a zoom can reach.                                                                                                                                                                                                                                                                                                                                                                                              |
| `portalTo`        | `GhostPortalTarget`                                                            | —                      | Teleport target for the Edit dates dialog and its date pickers, so they can render inside a theme scope. When not set, the nearest `GhostConfigProvider` decides, then `'body'`.                                                                                                                                                                                                                                                                |
| `range`           | `GanttRange`                                                                   | Required               | Inclusive visible dates. Required so server and client markup agree.                                                                                                                                                                                                                                                                                                                                                                            |
| `requestChange`   | `((request: GanttChangeRequest) => GanttOutcome \| PromiseLike<GanttOutcome>)` | —                      | Gets every change that a person makes, and answers whether it counts. Dates from a drag or from **Edit dates**, links, and the changes of each feature come through it, one action at a time. Update your data before you accept, and return `accepted`, `rejected` with a sentence, or `canceled`. Until a promise settles, the chart shows the change as pending. With it, `edit-request` is not emitted and `startDependency` is not called. |
| `resources`       | `readonly GanttResource[]`                                                     | `"[]"`                 | People, teams, rooms or machines. Handed to the features and to `useGhostGantt`.                                                                                                                                                                                                                                                                                                                                                                |
| `rowWindow`       | `GanttRowWindow`                                                               | —                      | Mounts only the rows near the visible ones, for charts with hundreds of tasks or more. Pass what `useGhostGanttRowWindow()` returns, from the first render on. The chart needs a limited height.                                                                                                                                                                                                                                                |
| `selected`        | `readonly string[]`                                                            | —                      | Controlled selection (`v-model:selected`). Omit it for a selection the chart keeps (`defaultSelected`), or for no selection state at all.                                                                                                                                                                                                                                                                                                       |
| `selectionMode`   | `GanttSelectionMode` `'multiple' \| 'single'`                                  | `"single"`             | Used only when `selected` is bound or `defaultSelected` is supplied.                                                                                                                                                                                                                                                                                                                                                                            |
| `split`           | `number`                                                                       | —                      | Controlled width of the table, in percent of the chart (`v-model:split`). 0 shows only the timeline and 100 only the table.                                                                                                                                                                                                                                                                                                                     |
| `startDependency` | `((link: GanttDependencyDraft) => void)`                                       | —                      | **Deprecated.** Use `requestChange` and `linkHandles`.                                                                                                                                                                                                                                                                                                                                                                                          |
| `taskAttrs`       | `((task: GanttTask) => GanttTaskAttrs \| undefined)`                           | —                      | Adds a `class` and `data-*` attributes to each task's row and to its lane in the timeline, for application CSS. Called during render, on the server too, so it must be pure. Any other name, and the chart's own `data-*` names, are dropped.                                                                                                                                                                                                   |
| `taskErrors`      | `readonly GanttTaskError[]`                                                    | `"[]"`                 | App-controlled messages; the chart never adds or clears entries.                                                                                                                                                                                                                                                                                                                                                                                |
| `tasks`           | `readonly GanttTask[]`                                                         | Required               | App-owned tasks. Sibling order is array order. Never sorted, filtered, cloned, or mutated.                                                                                                                                                                                                                                                                                                                                                      |
| `timeScale`       | `GanttTimeScale` `'day' \| 'month' \| 'quarter' \| 'week'`                     | `"day"`                | What the timeline header counts. Bars can be dragged in `day` and `week`; in `month` and `quarter` a day is too narrow, and Edit dates is the path. The application renders the control that changes it.                                                                                                                                                                                                                                        |
| `today`           | `CalendarDate`                                                                 | —                      | Optional today marker. Never computed with `new Date()`.                                                                                                                                                                                                                                                                                                                                                                                        |
| `zoom`            | `number`                                                                       | —                      | Controlled width of a day in pixels (`v-model:zoom`). The units of the header follow from it. Without it `timeScale` decides until somebody zooms.                                                                                                                                                                                                                                                                                              |
| `zoomable`        | `boolean`                                                                      | `true`                 | `false` leaves the wheel, two fingers and the `Alt` keys to the browser. `zoom` and the exposed methods still work.                                                                                                                                                                                                                                                                                                                             |

| Event         | Payload            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editRequest` | `GanttEditRequest` | Deprecated, use `requestChange`: with it, this event is not emitted. Proposes a completed, changed edit once: after Save in the Edit dates dialog (the dialog has closed and focus is back on the row), or on release of an activated bar or edge drag (the preview is removed first). The editor and a drag produce the same payload for the same dates. Not emitted for unchanged dates, Cancel, Escape, an interrupted drag, or when the task's dates change, it is removed, or it becomes read-only first. The intent is derived from the authoritative and proposed dates. Answer every request with revised tasks or a new taskErrors entry object. |
| `splitEnd`    | `number`           | The new width of the table in percent, once after each drag or key, to save it. Not after a canceled drag or a new window size.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

| Slot    | Slot props                                                                                                                                                                                               | Description                                                                                                   |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `bar`   | `error: string \| undefined`, `expanded: boolean \| undefined`, `level: number`, `preview: GanttScheduledDates \| undefined`, `selected: boolean \| undefined`, `task: GanttTask`                        | Visual label inside a bar. `aria-hidden`; must not contain focusable content.                                 |
| `cell`  | `column: GanttColumn`, `error: string \| undefined`, `expanded: boolean \| undefined`, `level: number`, `preview: GanttScheduledDates \| undefined`, `selected: boolean \| undefined`, `task: GanttTask` | Content of a cell of an application column. Must not contain focusable content. Default: `column.text(task)`. |
| `empty` | —                                                                                                                                                                                                        | Content of the empty chart.                                                                                   |
| `task`  | `error: string \| undefined`, `expanded: boolean \| undefined`, `level: number`, `preview: GanttScheduledDates \| undefined`, `selected: boolean \| undefined`, `task: GanttTask`                        | Title cell content. Must render text; the row's name is read from it. Default: `task.title`.                  |

<!-- @generated docs-api:vue/ghost-gantt end -->

### Template ref {#template-ref}

| Method                     | Description                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------ |
| `focusTask(id)`            | Focuses a visible row and makes it the `Tab` stop. Returns `false` for a hidden or missing task.       |
| `announce(text)`           | Sends a polite message through the chart's status element, for changes your app made to other tasks.   |
| `request(action, changes)` | Sends changes of your own controls through `requestChange`, as one request. Resolves with the outcome. |
| `zoomIn()` / `zoomOut()`   | Makes a day wider or narrower by half, with the date in the middle in place.                           |
| `zoomToFit()`              | Shows all tasks, or the whole `range` when that is shorter.                                            |
| `scrollToDate(date)`       | Brings a date to the middle of the timeline, without a zoom.                                           |

The [schedule-to-board round trip](./board.md#schedule-round-trip) on the
board page uses `focusTask(id)` to return focus to the task a planner left
from, after the schedule was reordered. [Show one set of issues in several
views](./board.md#several-views) adds a chart and the browser's Back.

## Not in this release {#not-yet}

- Planning backward from a date ("as late as possible"), and lag in working days.
- Timed work and an hour scale.
- A themed `GhostGantt` component in `@ghostvue/themes`. Themed apps use the
  opt-in [recipe stylesheet](#theme-recipe) on the headless chart instead.
