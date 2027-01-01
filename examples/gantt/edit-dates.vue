<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttExposed,
  type GanttScheduledDates,
  type GanttTask,
  type GanttTaskError,
} from '@ghostvue/vue'

const range = {
  start: new CalendarDate(2027, 6, 1),
  finish: new CalendarDate(2027, 6, 30),
}
const day = (value: number) => new CalendarDate(2027, 6, value)
const freeze = day(25)

// The application owns the schedule. The chart only proposes edits, so tasks
// are replaced immutably and never written by the chart.
const tasks = shallowRef<readonly GanttTask[]>([
  {
    id: 'release',
    title: 'Release',
    schedule: { kind: 'span', start: day(1), finish: day(10) },
  },
  {
    id: 'design',
    parentId: 'release',
    title: 'Design',
    schedule: { kind: 'span', start: day(1), finish: day(3) },
    editable: true,
  },
  {
    id: 'build',
    parentId: 'release',
    title: 'Build',
    schedule: { kind: 'span', start: day(4), finish: day(6) },
    editable: true,
  },
  {
    id: 'review',
    parentId: 'release',
    title: 'Review',
    schedule: { kind: 'span', start: day(7), finish: day(7) },
    editable: true,
  },
  {
    id: 'launch',
    parentId: 'release',
    title: 'Launch',
    schedule: { kind: 'milestone', date: day(9) },
    editable: true,
  },
  {
    id: 'docs',
    title: 'Docs',
    schedule: { kind: 'unscheduled' },
    editable: true,
  },
])

const dependencies: GanttDependency[] = [
  {
    id: 'design-build',
    type: 'finish-to-start',
    predecessorId: 'design',
    successorId: 'build',
  },
  {
    id: 'build-review',
    type: 'finish-to-start',
    predecessorId: 'build',
    successorId: 'review',
  },
  {
    id: 'review-launch',
    type: 'finish-to-start',
    predecessorId: 'review',
    successorId: 'launch',
  },
]

const taskErrors = shallowRef<readonly GanttTaskError[]>([])
const selected = shallowRef<readonly string[]>([])
const chart = useTemplateRef<GanttExposed>('chart')

const lastDay = (dates: GanttScheduledDates) =>
  dates.kind === 'span' ? dates.finish : dates.date
const firstDay = (dates: GanttScheduledDates) =>
  dates.kind === 'span' ? dates.start : dates.date

/* Moves a successor so it starts the day after `after`, keeping its duration. */
function startAfter(
  dates: GanttScheduledDates,
  after: CalendarDate,
): GanttScheduledDates {
  const shift = after.add({ days: 1 }).compare(firstDay(dates))
  return dates.kind === 'span'
    ? {
        kind: 'span',
        start: dates.start.add({ days: shift }),
        finish: dates.finish.add({ days: shift }),
      }
    : { kind: 'milestone', date: dates.date.add({ days: shift }) }
}

// Every request gets an observable answer: revised tasks (acceptance) or a
// new taskErrors entry object (rejection), even when the text repeats.
function onEditRequest(request: GanttEditRequest) {
  const others = taskErrors.value.filter(
    (entry) => entry.taskId !== request.taskId,
  )
  const task = tasks.value.find((candidate) => candidate.id === request.taskId)
  if (!task) return
  if (lastDay(request.proposed).compare(freeze) >= 0) {
    taskErrors.value = [
      ...others,
      {
        taskId: task.id,
        message: `${task.title} not moved: the release freeze starts June 25.`,
      },
    ]
    return
  }

  // Accept, then apply this application's own policy: successors that would
  // start before their predecessor finishes move later, keeping duration.
  const schedules = new Map(
    tasks.value.map((candidate) => [candidate.id, candidate.schedule]),
  )
  schedules.set(task.id, request.proposed)
  const moved: string[] = []
  const queue = [task.id]
  while (queue.length > 0) {
    const id = queue.shift() ?? ''
    const finished = schedules.get(id)
    if (!finished || finished.kind === 'unscheduled') continue
    for (const dependency of dependencies) {
      if (dependency.predecessorId !== id) continue
      const next = schedules.get(dependency.successorId)
      if (!next || next.kind === 'unscheduled') continue
      if (firstDay(next).compare(lastDay(finished)) > 0) continue
      schedules.set(dependency.successorId, startAfter(next, lastDay(finished)))
      if (!moved.includes(dependency.successorId))
        moved.push(dependency.successorId)
      queue.push(dependency.successorId)
    }
  }

  // Revised dates and the cleared error arrive in one update.
  taskErrors.value = others
  tasks.value = tasks.value.map((candidate) => {
    const schedule = schedules.get(candidate.id)
    return schedule && schedule !== candidate.schedule
      ? { ...candidate, schedule }
      : candidate
  })
  if (moved.length > 0) {
    const titles = moved.map(
      (id) => tasks.value.find((candidate) => candidate.id === id)?.title ?? id,
    )
    const list = new Intl.ListFormat('en-US').format(titles)
    // The chart announces the accepted task; downstream changes are the
    // application's to describe.
    chart.value?.announce(`${list} moved to keep their dependencies.`)
  }
}
</script>

<template>
  <GhostGantt
    ref="chart"
    v-model:selected="selected"
    class="gantt-demo"
    aria-label="Editable release plan"
    :tasks="tasks"
    :dependencies="dependencies"
    :range="range"
    :task-errors="taskErrors"
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks are planned.</template>
  </GhostGantt>
</template>

<style>
/*
 * Headless GhostGantt ships structure, ARIA, and day offsets only, so this
 * sample brings its own consumer CSS. It is unscoped on purpose so the block
 * can be copied into an app stylesheet as is; the `gantt-demo` class keeps it
 * from reaching other charts. It is the path for apps without
 * `@ghostvue/themes`; themed apps import `@ghostvue/themes/recipes/gantt.css`
 * instead, as the release plan example does.
 *
 * The chart publishes integer day offsets as custom properties
 * (--ghost-gantt-offset, --ghost-gantt-days, --ghost-gantt-range-days, and
 * the connector from/to day and row); this stylesheet multiplies them by
 * --ghost-gantt-day-width and --ghost-gantt-row-height. Colors read GhostVue
 * semantic tokens when a theme is loaded and fall back to CSS system colors.
 */

.gantt-demo {
  --ghost-gantt-day-width: 1.75rem;
  /* Tall enough for a cell with three wrapped lines of 0.75rem text. */
  --ghost-gantt-row-height: 4rem;
  --gantt-demo-header-height: 3rem;
  /* Room for the handle of a bar that starts on the first day. */
  --gantt-demo-gutter: 1.5rem;

  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  max-inline-size: 100%;
}

/* ---- One scroll surface for the table and the timeline ---- */

.gantt-demo [data-part='view'] {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  /* Makes 1cqi one percent of the visible width. */
  container-type: inline-size;
  isolation: isolate;
  max-block-size: 28rem;
  overflow: auto;
}

.gantt-demo [data-part='body'] {
  display: flex;
  inline-size: max-content;
  min-inline-size: 100%;
}

/*
 * The table stays at the start while the timeline scrolls. It clips instead of
 * scrolling, or its header would no longer stick to the top of the view. Until
 * someone moves the divider, --ghost-gantt-split is not set and the table is as
 * wide as its columns, up to 60% of the chart.
 */
.gantt-demo [data-part='treegrid'] {
  background-color: var(--ghost-surface-bg, Canvas);
  box-sizing: border-box;
  flex: none;
  inline-size: calc(var(--ghost-gantt-split) * 1cqi);
  inset-inline-start: 0;
  max-inline-size: max(60cqi, var(--ghost-gantt-split, 0) * 1cqi);
  overflow: clip;
  position: sticky;
  z-index: 2;
}

/* A target of 1.5rem over the edge of the table, with a line in the middle. */
.gantt-demo [data-part='divider'] {
  --gantt-demo-divider: var(--ghost-border-default, GrayText);

  background: linear-gradient(
      var(--gantt-demo-divider),
      var(--gantt-demo-divider)
    )
    center / 1px 100% no-repeat;
  cursor: col-resize;
  flex: none;
  inline-size: 1.5rem;
  inset-inline-start: clamp(
    0px,
    var(--ghost-gantt-table-width, 0px) - 0.75rem,
    100cqi - 1.5rem
  );
  margin-inline: -0.75rem;
  outline: none;
  position: sticky;
  z-index: 3;
}

.gantt-demo[data-gantt-split='chart'] [data-part='divider'] {
  margin-inline: 0 -1.5rem;
}

.gantt-demo[data-gantt-split='table'] [data-part='divider'] {
  margin-inline: -1.5rem 0;
}

.gantt-demo [data-part='divider']:is(:hover, :focus-visible, [data-dragging]) {
  --gantt-demo-divider: var(--ghost-focus-ring-color, Highlight);

  background-size: 4px 100%;
}

/* ---- The table ---- */

.gantt-demo [role='row'] {
  box-sizing: border-box;
  display: flex;
  inline-size: max-content;
  min-inline-size: 100%;
  position: relative;
}

/* A row and its bar are two elements, so both need the same fixed height. */
.gantt-demo :is([data-part='row'], [data-part='lane']) {
  --gantt-demo-fill: var(--ghost-surface-bg, Canvas);

  block-size: var(--ghost-gantt-row-height);
}

.gantt-demo [data-part='header'] {
  --gantt-demo-fill: var(--ghost-surface-muted-bg, Canvas);

  background-color: var(--gantt-demo-fill);
  block-size: var(--gantt-demo-header-height);
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
  box-sizing: border-box;
  font-weight: 600;
  inset-block-start: 0;
  position: sticky;
  z-index: 3;
}

.gantt-demo [role='row'] > * {
  align-items: center;
  background-color: var(--gantt-demo-fill);
  box-sizing: border-box;
  align-content: center;
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
  inline-size: 12rem;
  overflow: hidden;
  padding: 0.25rem 0.5rem;
  /* Moved by the scrollbar of a table that is narrower than its columns. */
  translate: var(--ghost-gantt-table-offset, 0);
}

.gantt-demo [data-part='row'] > * {
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
}

/* Task stays in view and takes the space that is left. */
.gantt-demo [role='row'] > [data-part='title'] {
  flex: 1 0 auto;
  inline-size: 9rem;
  position: relative;
  translate: none;
  z-index: 1;
}

.gantt-demo [role='row'] > [data-part='dependencies'] {
  inline-size: 16rem;
}

.gantt-demo [data-part='table-scrollbar'] {
  background-color: var(--ghost-surface-bg, Canvas);
  inset-block-end: 0;
  overflow: auto hidden;
  position: sticky;
  z-index: 2;
}

.gantt-demo [data-part='row'][data-level='2'] > [data-part='title'] {
  padding-inline-start: 1.75rem;
}

/* The chart marks both elements of the row with the focus. */
.gantt-demo [data-part='row'] {
  outline: none;
}

.gantt-demo [data-gantt-focus]::after {
  border: solid var(--ghost-focus-ring-color, Highlight);
  border-width: 2px 0;
  content: '';
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: 2;
}

/* Like the lane, past the days when they are narrower than the chart. */
.gantt-demo [data-part='lane'][data-gantt-focus]::after {
  inset-inline: -100vw;
}

/* A tint, as the Gantt recipe uses, so primary bars stay visible on it. */
.gantt-demo :is([data-part='row'], [data-part='lane'])[data-selected] {
  --gantt-demo-fill: color-mix(
    in oklch,
    var(--ghost-action-primary-bg, Highlight)
      calc(100% * var(--ghost-state-mix-soft, 0.12)),
    var(--ghost-surface-bg, Canvas)
  );
}

.gantt-demo [data-part='toggle'] {
  cursor: pointer;
  display: inline-block;
  inline-size: 1rem;
  text-align: center;
}

.gantt-demo [data-part='toggle']::before {
  content: '▸';
}

.gantt-demo [data-part='toggle'][data-expanded]::before {
  content: '▾';
}

.gantt-demo [data-part='row'] > [data-part='dependencies'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  line-height: 1.25;
}

.gantt-demo [data-part='dependencies'] [data-dangling] {
  font-style: italic;
}

.gantt-demo [data-part='edit-button'] {
  background: transparent;
  border: 1px solid var(--ghost-border-strong, ButtonBorder);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 0.75rem;
  padding: 0.125rem 0.375rem;
}

.gantt-demo [data-part='row'] [data-part='error'] {
  color: var(--ghost-status-danger-fg, CanvasText);
  flex-basis: 100%;
  font-size: 0.75rem;
}

/* ---- The timeline ---- */

.gantt-demo [data-part='timeline'] {
  flex: 1 0 auto;
  isolation: isolate;
  overflow: clip;
  padding-inline: var(--gantt-demo-gutter);
}

.gantt-demo [data-part='timeline'] > [data-part='header'] {
  margin-inline: calc(-1 * var(--gantt-demo-gutter));
}

.gantt-demo :is([data-gantt-month], [data-gantt-day]) {
  inline-size: calc(var(--ghost-gantt-days) * var(--ghost-gantt-day-width));
  inset-inline-start: calc(
    var(--gantt-demo-gutter) + var(--ghost-gantt-offset) *
      var(--ghost-gantt-day-width)
  );
  overflow: hidden;
  position: absolute;
  text-align: center;
  white-space: nowrap;
}

.gantt-demo [data-gantt-month] {
  inset-block-start: 0.25rem;
  text-align: start;
}

.gantt-demo [data-gantt-day] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  font-weight: 400;
  inset-block-end: 0.25rem;
}

/* As wide as the days of the range. Everything in it is placed from its start. */
.gantt-demo [data-part='plot'] {
  inline-size: calc(
    var(--ghost-gantt-range-days) * var(--ghost-gantt-day-width)
  );
  isolation: isolate;
  position: relative;
}

.gantt-demo :is([data-part='grid'], [data-part='links']) {
  inset: 0;
  position: absolute;
}

/* No elements for days: the day grid is a background. */
.gantt-demo [data-part='grid'] {
  background-image: linear-gradient(
    to right,
    var(--ghost-border-muted, GrayText) 1px,
    transparent 1px
  );
  background-size: var(--ghost-gantt-day-width) 100%;
}

/* After a zoom the chart has an element for each line, of a day or a longer unit. */
.gantt-demo [data-part='grid']:has(> [data-part='unit-line']) {
  background-image: none;
}

.gantt-demo [data-part='unit-line'] {
  border-inline-start: 1px solid var(--ghost-border-muted, GrayText);
  inset-block: 0;
  inset-inline-start: calc(
    var(--ghost-gantt-offset) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

.gantt-demo [data-part='today'] {
  border-inline-start: 2px solid var(--ghost-status-danger-fg, CanvasText);
  inset-block: 0;
  inset-inline-start: calc(
    (var(--ghost-gantt-offset) + 0.5) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

/* An elbow from the predecessor's finish edge down to the successor's start. */
.gantt-demo [data-part='connector'] {
  block-size: calc(
    (var(--ghost-gantt-to-row) - var(--ghost-gantt-from-row)) *
      var(--ghost-gantt-row-height)
  );
  border-block-start: 1px solid var(--ghost-text-muted, GrayText);
  border-inline-end: 1px solid var(--ghost-text-muted, GrayText);
  inline-size: max(
    0.375rem,
    calc(
      (var(--ghost-gantt-to-day) - var(--ghost-gantt-from-day)) *
        var(--ghost-gantt-day-width) + 0.375rem
    )
  );
  inset-block-start: calc(
    (var(--ghost-gantt-from-row) + 0.5) * var(--ghost-gantt-row-height)
  );
  inset-inline-start: calc(
    var(--ghost-gantt-from-day) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

/* ---- A lane for each row, with its bar ---- */

.gantt-demo [data-part='lane'] {
  position: relative;
}

/* Goes on to both ends of the timeline, under the day grid. */
.gantt-demo [data-part='lane']::before {
  background-color: var(--gantt-demo-fill);
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
  content: '';
  inset-block: 0;
  inset-inline: -100vw;
  position: absolute;
  z-index: -1;
}

.gantt-demo [data-part='bar'] {
  background-color: var(--ghost-action-primary-bg, Highlight);
  block-size: 1.25rem;
  border-radius: var(--ghost-radius-sm, 0.25rem);
  inline-size: calc(var(--ghost-gantt-days) * var(--ghost-gantt-day-width));
  inset-block-start: calc(50% - 0.625rem);
  inset-inline-start: calc(
    var(--ghost-gantt-offset) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

.gantt-demo [data-gantt-parent] > [data-part='bar'] {
  background-color: var(--ghost-text-muted, GrayText);
  block-size: 0.5rem;
  inset-block-start: calc(50% - 0.25rem);
}

.gantt-demo [data-part='bar'][data-clipped-start] {
  border-start-start-radius: 0;
  border-end-start-radius: 0;
}

.gantt-demo [data-part='bar'][data-clipped-finish] {
  border-start-end-radius: 0;
  border-end-end-radius: 0;
}

.gantt-demo [data-part='milestone'] {
  background-color: var(--ghost-status-warning-fg, CanvasText);
  block-size: 0.875rem;
  inline-size: 0.875rem;
  inset-block-start: calc(50% - 0.4375rem);
  inset-inline-start: calc(
    (var(--ghost-gantt-offset) + 0.5) * var(--ghost-gantt-day-width) - 0.4375rem
  );
  position: absolute;
  rotate: 45deg;
}

/*
 * Drag targets on editable tasks: the body moves the task and the edges
 * resize it. Each edge is a 24 px target straddling its end of the bar, so
 * even a one-day bar keeps a body between them.
 */
.gantt-demo :is([data-part='bar'], [data-part='milestone'])[data-editable] {
  cursor: grab;
}

/* Docs has no dates yet: dragging in its empty lane draws them. */
.gantt-demo [data-part='lane'][data-kind='unscheduled'][data-editable] {
  cursor: crosshair;
}

.gantt-demo :is([data-part='start-edge'], [data-part='finish-edge']) {
  block-size: 1.5rem;
  cursor: ew-resize;
  inline-size: 1.5rem;
  inset-block-start: calc(50% - 0.75rem);
  position: absolute;
}

.gantt-demo [data-part='start-edge'] {
  inset-inline-start: -0.75rem;
}

.gantt-demo [data-part='finish-edge'] {
  inset-inline-end: -0.75rem;
}

/* The bar being dragged, drawn at its preview dates. */
.gantt-demo [data-state='previewing'] {
  cursor: grabbing;
  outline: 2px dashed var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

[data-ghost-gantt-editor-overlay] {
  background-color: rgb(0 0 0 / 40%);
  inset: 0;
  position: fixed;
  z-index: 40;
}

[data-ghost-gantt-editor] {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: var(--ghost-radius-lg, 0.5rem);
  color: var(--ghost-surface-fg, CanvasText);
  inset-block-start: 20%;
  inset-inline: 0;
  margin-inline: auto;
  max-inline-size: min(26rem, calc(100vw - 2rem));
  font-family: system-ui, sans-serif;
  padding: 1rem 1.25rem;
  position: fixed;
  z-index: 41;
}

[data-ghost-gantt-editor] h2 {
  font-size: 1rem;
  margin: 0 0 0.75rem;
}

[data-ghost-gantt-editor] [data-part='editor-form'] {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: 1fr 1fr;
}

/* Label above; the date input and its calendar button side by side. */
[data-ghost-gantt-editor] [data-part='field'] {
  align-items: center;
  display: grid;
  gap: 0.25rem;
  grid-column: 1 / -1;
  grid-template-columns: 1fr auto;
}

[data-ghost-gantt-editor]
  [data-part='field']
  > :is(label, [data-part='field-error']) {
  grid-column: 1 / -1;
}

[data-ghost-gantt-editor] :is([data-part='field-error'], [data-part='error']) {
  color: var(--ghost-status-danger-fg, CanvasText);
  font-size: 0.875rem;
  margin: 0;
}

[data-ghost-gantt-editor] :is(input, button) {
  font: inherit;
  min-block-size: 2.25rem;
  padding: 0.25rem 0.5rem;
}

@media (forced-colors: active) {
  .gantt-demo [data-part='bar'],
  .gantt-demo [data-part='milestone'] {
    background-color: CanvasText;
    forced-color-adjust: none;
  }
}
</style>
