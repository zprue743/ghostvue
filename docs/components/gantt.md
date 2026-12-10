# GhostGantt

`GhostGantt` is a headless, date-only Gantt chart. It renders a schedule your
app supplies: a task list with titles, dates, and dependencies, aligned with a
timeline of bars, milestones, and finish-to-start connectors. Planners can
inspect what blocks a task from the keyboard and propose new dates with
**Edit dates**, or by dragging a bar or its edges. The chart never schedules: it emits one `editRequest`, and
your app accepts it by supplying revised `tasks` or rejects it through
`taskErrors`.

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
expands it again.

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
its children.

## Propose, then let the app decide {#edit-request}

<GhostExample id="gantt/edit-dates" />

On an editable task (`editable: true`), `Enter` or `F2` on the row opens the
**Edit dates** dialog. The Edit dates button in the row does the same for
pointer and screen reader users. A span shows Start and Finish fields, a
milestone shows one Date field, and an unscheduled task shows empty Start and
Finish fields.

**Save** checks only that the fields are filled in and that Finish is not
before Start. It then closes the dialog, returns focus to the row, and emits
`editRequest` once if the dates changed:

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
`change-finish`. Giving an unscheduled task dates is a `schedule`. Unchanged
dates, **Cancel**, and `Escape` emit nothing.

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

When you accept a retry for a task that has an error, remove its entry in the
same update as the revised dates. The chart never hides or clears your
messages.

If the task's dates change while its dialog is open, the fields reset to the
new dates and the dialog says so ("Build changed to June 5 to June 7. Review
the dates and save again."). If the task is removed, the dialog closes and
focus moves to a nearby row. If it becomes read-only, the dialog closes as if
canceled.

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
- **Preview.** While dragging, the bar has `data-state="previewing"`, the
  row's Dates text shows the preview dates, and its connectors follow. Near
  the timeline's left or right edge the chart scrolls itself, never the page.

Releasing emits the same `editRequest` as Edit dates would for the same
dates: dragging Design's finish edge from June 3 to June 6 is
`{ taskId: 'design', intent: 'change-finish', proposed: { kind: 'span', start: 2027-06-01, finish: 2027-06-06 } }`.
A body drag is always a `move`; an edge drag is a `change-start` or
`change-finish`. The preview is removed before the request, so the bar shows
the authoritative dates until you answer, exactly as after Save.

`Escape`, the window losing focus, the page being hidden, or the browser
canceling the pointer stops the drag without emitting. Your updates also stop
it: when the task's dates change, it is removed, its row is collapsed away,
or it becomes read-only, the drag ends, emits nothing, and the chart
announces why ("Design changed to June 2 to June 4. Move canceled." or
"Resize canceled."). Renaming or reordering tasks does not interrupt it.

Edit dates stays the keyboard path and the precise one on touch screens.

## Selection {#selection}

Rows have no selection state unless you bind `v-model:selected`. Then `Space`
selects the focused row (`selectionMode="single"`) or toggles it
(`selectionMode="multiple"`), and the arrow keys only move focus. The chart
never drops an ID from `selected` because its row is hidden, filtered out, or
missing: it cannot tell a deletion from a filter. Remove the ID yourself after
you confirm a deletion.

Expansion works the same way with `v-model:expanded`, or uncontrolled with
`defaultExpanded` (all parents by default). IDs that are not parents are kept
in the emitted array.

## Keyboard {#keyboard}

The chart is one `Tab` stop. Rows are the focus unit; cells are not focused
separately.

| Key                     | Action                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `Tab` / `Shift+Tab`     | Enter the chart on the remembered row (the first row the first time), or leave it.               |
| `ArrowDown` / `ArrowUp` | Next or previous visible row. No wrap.                                                           |
| `Home` / `End`          | First or last visible row. `Ctrl+Home` and `Ctrl+End` do the same.                               |
| `PageDown` / `PageUp`   | Move by the number of fully visible rows.                                                        |
| `ArrowRight`            | Expand a collapsed parent, or move to the first child of an expanded one.                        |
| `ArrowLeft`             | Collapse an expanded parent, or move from a child to its parent.                                 |
| `Enter` / `F2`          | Open Edit dates on an editable row.                                                              |
| `Space`                 | Select or toggle the row when `selected` is bound.                                               |
| `Escape`                | Cancel a drag, or close Edit dates without saving. Otherwise not handled, so a dialog may close. |

In right-to-left layouts `ArrowRight` and `ArrowLeft` swap. Pass `dir`, or let
the chart read the root's computed direction when a key is pressed.

## Accessibility {#accessibility}

- Name the chart with `aria-label` or `aria-labelledby`. Development builds
  warn when neither is present.
- The chart is a `treegrid`. Each row has its level, position, expanded state,
  and selected state (when bound). Its name is its title and dates ("Build,
  June 4 to June 6, 3 days"), and its description is its dependencies and any
  error.
- The timeline (bars, milestones, connectors, the today marker, and the day
  labels) is `aria-hidden`: every fact it shows is also in the Dates and
  Dependencies text.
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
- The treegrid itself is the scroll surface. On narrow screens the timeline
  scrolls inside it, not the page.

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
`default.css` already includes. With a palette plus `base.css` instead, import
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

- **Look.** Colors come from semantic tokens, so light and dark modes and every
  palette apply. Spacing, radii, row height, and day width follow the density
  (`data-ghost-density`).
- **Geometry.** Set `--ghost-gantt-day-width` and `--ghost-gantt-row-height` on
  the chart or any ancestor to change the scale; the recipe only reads them,
  with a density default. Rows have a fixed height, so long error messages or
  dependency lists are clipped; raise the row height if yours need more lines.
- **States.** Selected rows, the bar being dragged, rejected edits, bars
  clipped by `range`, dependencies on missing tasks, milestones, parent rows,
  the today line, and focused rows each have a treatment that does not rely
  on color alone, including under forced colors. Drop transitions stop under
  reduced motion.
- **Narrow charts.** The root is an inline-size container. Below 40rem the
  Dates and Dependencies columns are hidden visually but still read by screen
  readers, the Task column stays put, and the timeline scrolls inside the
  chart. In a flex or grid layout, give the chart a width (for example
  `inline-size: 100%`), because a size container does not grow to fit its
  content.
- **Built-in controls.** Edit dates, Save and Cancel and the editor dialog use
  the button and dialog recipes (see below), so the Gantt recipe does not
  restyle them. The editor is themed when the theme host is on `<html>` or
  `<body>`, because the dialog is portaled there.
- **Overrides.** Every rule is in the `ghostvue-theme` layer with zero
  specificity, so any rule of yours wins, even a single class selector.

### Styling hooks {#styling-hooks}

Apps without `@ghostvue/themes`, or that want their own look, style the chart
through these hooks. The [Edit dates example](#edit-request) carries a complete
consumer stylesheet to copy.

The chart adds `data-part` values for each piece: `root`, `treegrid`,
`header`, `row`, `title`, `toggle`, `dates`, `edit-button`, `dependencies`,
`timeline`, `bar`, `start-edge`, `finish-edge`, `milestone`, `connector`,
`today`, `error`, `empty`, and `status`. Rows, bars, and markers carry state
attributes such as `data-kind`, `data-level`, `data-expanded`,
`data-selected`, `data-editable`, `data-invalid`, `data-clipped-start`, and
`data-clipped-finish`; the bar or marker being dragged has
`data-state="previewing"`; a dependency line whose other task is missing has
`data-dangling`.

Edges are empty elements inside the bar. Give each one at least a 24×24 pixel
target, and place them outside bars too narrow to hold both edges and a body.
Editable bars carry inline `touch-action`, `user-select`, and callout styles
that make dragging work; they are behavior, not theming hooks, so do not
override them.

Positions are integer day offsets in custom properties, never pixels:

- Bars and header labels: `--ghost-gantt-offset` (day columns from
  `range.start`) and `--ghost-gantt-days`.
- Milestones and the today marker: `--ghost-gantt-offset`.
- The treegrid: `--ghost-gantt-range-days`.
- Connectors: `--ghost-gantt-from-day`, `--ghost-gantt-from-row`,
  `--ghost-gantt-to-day`, and `--ghost-gantt-to-row`.

Multiply them by your own `--ghost-gantt-day-width` and
`--ghost-gantt-row-height`. The Edit dates dialog is portaled to the body;
style it through `[data-ghost-gantt-editor]`.

The Edit dates, Save and Cancel buttons and the editor dialog carry the
classes of their standalone themed components, so a theme scope styles them
without consumer CSS: Edit dates is a small neutral button, Save the default
button and Cancel a neutral one. The dialog is portaled to the body, so the
recipes reach it when the theme host is on `<html>` or `<body>`.

## API

<!-- @generated docs-api:vue/ghost-gantt begin -->

<!-- Source: packages/vue/manifests/ghost-gantt.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                         | Default    | Description                                                                                           |
| ----------------- | ---------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `defaultExpanded` | `'all' \| readonly string[]` | `"all"`    | Initial expanded parents when `expanded` is omitted.                                                  |
| `dependencies`    | `readonly GanttDependency[]` | `"[]"`     | Finish-to-start links, rendered as supplied, including overlapping and dangling dependencies.         |
| `dir`             | `GanttDirection`             | —          | Timeline and arrow direction. When omitted, read from the root's computed `direction` in the browser. |
| `expanded`        | `readonly string[]`          | —          | Controlled expanded parent IDs (`v-model:expanded`). Omit for uncontrolled.                           |
| `locale`          | `string`                     | `"en-US"`  | `Intl` locale for date text. Explicit so SSR and hydration format identically.                        |
| `messages`        | `Partial<GanttMessages>`     | —          | Overrides for labels, descriptions, and announcements.                                                |
| `range`           | `GanttRange`                 | Required   | Inclusive visible dates. Required so server and client markup agree.                                  |
| `selected`        | `readonly string[]`          | —          | Controlled selection (`v-model:selected`). When omitted, rows have no selection state.                |
| `selectionMode`   | `GanttSelectionMode`         | `"single"` | Used only when `selected` is bound.                                                                   |
| `taskErrors`      | `readonly GanttTaskError[]`  | `"[]"`     | App-controlled messages; the chart never adds or clears entries.                                      |
| `tasks`           | `readonly GanttTask[]`       | Required   | App-owned tasks. Sibling order is array order. Never sorted, filtered, cloned, or mutated.            |
| `today`           | `CalendarDate`               | —          | Optional today marker. Never computed with `new Date()`.                                              |

| Event         | Payload            | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `editRequest` | `GanttEditRequest` | Proposes a completed, changed edit once: after Save in the Edit dates dialog (the dialog has closed and focus is back on the row), or on release of an activated bar or edge drag (the preview is removed first). The editor and a drag produce the same payload for the same dates. Not emitted for unchanged dates, Cancel, Escape, an interrupted drag, or when the task's dates change, it is removed, or it becomes read-only first. The intent is derived from the authoritative and proposed dates. Answer every request with revised tasks or a new taskErrors entry object. |

| Slot    | Slot props                                                                                                                                                                        | Description                                                                                  |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `bar`   | `error: string \| undefined`, `expanded: boolean \| undefined`, `level: number`, `preview: GanttScheduledDates \| undefined`, `selected: boolean \| undefined`, `task: GanttTask` | Visual label inside a bar. `aria-hidden`; must not contain focusable content.                |
| `empty` | —                                                                                                                                                                                 | Content of the empty chart.                                                                  |
| `task`  | `error: string \| undefined`, `expanded: boolean \| undefined`, `level: number`, `preview: GanttScheduledDates \| undefined`, `selected: boolean \| undefined`, `task: GanttTask` | Title cell content. Must render text; the row's name is read from it. Default: `task.title`. |

<!-- @generated docs-api:vue/ghost-gantt end -->

### Template ref {#template-ref}

| Method           | Description                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `focusTask(id)`  | Focuses a visible row and makes it the `Tab` stop. Returns `false` for a hidden or missing task.     |
| `announce(text)` | Sends a polite message through the chart's status element, for changes your app made to other tasks. |

The [schedule-to-board round trip](./board.md#schedule-round-trip) on the
board page uses `focusTask(id)` to return focus to the task a planner left
from, after the schedule was reordered.

## Not in this release {#not-yet}

- Scheduling: rescheduling, dependency enforcement, critical paths, and
  parent roll-ups. Linked tasks that overlap are drawn as supplied.
- Timed work, working calendars, zoom levels beyond days, dependency types
  other than finish-to-start, and virtualized rows.
- A themed `GhostGantt` component in `@ghostvue/themes`. Themed apps use the
  opt-in [recipe stylesheet](#theme-recipe) on the headless chart instead.
