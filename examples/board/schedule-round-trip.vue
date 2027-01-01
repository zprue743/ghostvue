<script setup lang="ts">
import '@ghostvue/themes/recipes/board.css'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostBoard,
  GhostGantt,
  GhostVisuallyHidden,
  type BoardCard,
  type BoardCardId,
  type BoardColumn,
  type BoardExposed,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type GanttExposed,
  type GanttTask,
  type GanttTaskId,
} from '@ghostvue/vue'

/*
 * A planner goes from a task in the sprint schedule to the board card linked
 * to it, and back. Neither component knows about the other. This page owns
 * the link between task and card IDs, both views' filters, a one-off
 * "reveal" of a card the board filter hides, and where to return to.
 *
 * Task and card IDs are different on purpose, and two cards share the title
 * "Fix login": the link is resolved by ID only, so a renamed or duplicated
 * title never sends the planner to the wrong card.
 */

type PersonId = 'maya' | 'sam'

const people: Record<PersonId, string> = { maya: 'Maya', sam: 'Sam' }

/* The signed-in user, for the board's "Assigned to me" filter. */
const me: PersonId = 'sam'

type SprintId = 's12' | 's13'

interface ScheduleTask extends GanttTask {
  readonly sprintId: SprintId
}

type ScheduleFilter = 'sprint' | 'all'
type BoardFilter = 'mine' | 'all'

interface Issue extends BoardCard {
  readonly assigneeId: PersonId
  readonly summary: string
}

const currentSprint: SprintId = 's12'

const day = (value: number) => new CalendarDate(2027, 6, value)
// Sprint 12 and the start of Sprint 13, so every bar is in view.
const range = { start: day(7), finish: day(25) }
const today = day(8)

const tasks = shallowRef<readonly ScheduleTask[]>([
  {
    id: 'task-27',
    title: 'Design review',
    sprintId: 's12',
    schedule: { kind: 'span', start: day(7), finish: day(8) },
  },
  {
    id: 'task-31',
    title: 'Fix login',
    sprintId: 's12',
    schedule: { kind: 'span', start: day(7), finish: day(9) },
  },
  {
    id: 'task-29',
    title: 'Add CSV export',
    sprintId: 's12',
    schedule: { kind: 'span', start: day(9), finish: day(14) },
  },
  {
    id: 'task-33',
    title: 'Update docs',
    sprintId: 's12',
    schedule: { kind: 'span', start: day(15), finish: day(16) },
  },
  {
    id: 'task-40',
    title: 'Audit log retention',
    sprintId: 's13',
    schedule: { kind: 'span', start: day(21), finish: day(25) },
  },
])

/*
 * App-supplied links from a scheduled task to its board card. In an app this
 * comes from the records (for example an issue key on both); it is never
 * derived from titles.
 */
const cardForTask: ReadonlyMap<GanttTaskId, BoardCardId> = new Map([
  ['task-27', 'card-212'],
  ['task-31', 'card-214'],
  ['task-29', 'card-208'],
  ['task-33', 'card-207'],
  ['task-40', 'card-220'],
])

const columns: readonly BoardColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const issues = shallowRef<readonly Issue[]>([
  {
    id: 'card-207',
    columnId: 'todo',
    title: 'Update docs',
    assigneeId: 'sam',
    summary: 'Document the new sign-in settings.',
  },
  {
    id: 'card-214',
    columnId: 'todo',
    title: 'Fix login',
    assigneeId: 'maya',
    summary: 'Sessions expire early on Safari.',
  },
  {
    id: 'card-209',
    columnId: 'todo',
    title: 'Refactor auth',
    assigneeId: 'sam',
    summary: 'Move token refresh into one module.',
  },
  {
    id: 'card-220',
    columnId: 'todo',
    title: 'Audit log retention',
    assigneeId: 'maya',
    summary: 'Keep audit events for 400 days.',
  },
  {
    id: 'card-212',
    columnId: 'doing',
    title: 'Design review',
    assigneeId: 'maya',
    summary: 'Review the billing settings layout.',
  },
  {
    id: 'card-208',
    columnId: 'doing',
    title: 'Add CSV export',
    assigneeId: 'sam',
    summary: 'Export invoices from the billing page.',
  },
  {
    // A different card with the same title as Maya's: the link never matches it.
    id: 'card-201',
    columnId: 'done',
    title: 'Fix login',
    assigneeId: 'sam',
    summary: 'Password reset link opened the wrong page.',
  },
])

/* ---- Navigation ------------------------------------------------------- */

type View = 'schedule' | 'board'

/** Where Back to schedule returns: the task and the filter it was shown under. */
interface ScheduleOrigin {
  readonly taskId: GanttTaskId
  readonly filter: ScheduleFilter
}

const view = shallowRef<View>('schedule')
const origin = shallowRef<ScheduleOrigin | null>(null)

/* ---- Schedule state --------------------------------------------------- */

const scheduleFilter = shallowRef<ScheduleFilter>('sprint')
const selectedTasks = shallowRef<readonly GanttTaskId[]>([])

const shownTasks = computed(() =>
  scheduleFilter.value === 'sprint'
    ? tasks.value.filter((task) => task.sprintId === currentSprint)
    : tasks.value,
)

/*
 * The chart keeps a selected ID even when the filter hides its row, so only
 * a task that is shown can be taken to the board.
 */
const selectedTask = computed(() =>
  shownTasks.value.find((task) => task.id === selectedTasks.value[0]),
)

/* ---- Board state ------------------------------------------------------ */

const boardFilter = shallowRef<BoardFilter>('mine')
/** The card this visit came to show, resolved by ID from the link. */
const linkedCardId = shallowRef<BoardCardId | null>(null)
/** A card shown although the filter hides it. Lives for one board visit at most. */
const revealedCardId = shallowRef<BoardCardId | null>(null)
const openDetails = shallowRef<ReadonlySet<BoardCardId>>(new Set())
const selectedCards = shallowRef<ReadonlySet<BoardCardId>>(
  new Set(['card-209']),
)

const matchesFilter = (issue: Issue) =>
  boardFilter.value === 'all' || issue.assigneeId === me

/*
 * The cards the board is given. A revealed card keeps its place in the full
 * order, so it appears in its actual column and position among the filtered
 * cards instead of being appended somewhere.
 */
const shownCards = computed(() =>
  issues.value.filter(
    (issue) => matchesFilter(issue) || issue.id === revealedCardId.value,
  ),
)

const linkedCard = computed(() =>
  issues.value.find((issue) => issue.id === linkedCardId.value),
)

/** The linked card exists but the current filter leaves it out. */
const linkedCardHidden = computed(
  () =>
    linkedCard.value !== undefined &&
    !matchesFilter(linkedCard.value) &&
    revealedCardId.value !== linkedCard.value.id,
)

/* The notice shows only while there is something to explain. */
const showNotice = computed(
  () =>
    linkedCardId.value !== null &&
    (linkedCard.value === undefined ||
      linkedCardHidden.value ||
      revealedCardId.value !== null),
)

const isRevealed = (issue: Issue) =>
  issue.id === revealedCardId.value && !matchesFilter(issue)

const filterLabel = computed(() =>
  boardFilter.value === 'mine' ? 'Assigned to me' : 'All cards',
)

const gantt = useTemplateRef<GanttExposed>('gantt')
const board = useTemplateRef<BoardExposed>('board')
/* The themed controls expose focus(), which forwards to their focusable element. */
interface Focusable {
  focus: (options?: FocusOptions) => void
}
const boardFilterControl = useTemplateRef<Focusable>('boardFilterControl')
const revealButton = useTemplateRef<Focusable>('revealButton')
const backButton = useTemplateRef<Focusable>('backButton')
// The Move to… dialog and its lists teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

/* Any other filter ends a reveal; the revealed card would no longer be "outside" it. */
watch(boardFilter, () => {
  revealedCardId.value = null
})

async function showOnBoard(): Promise<void> {
  const task = selectedTask.value
  if (!task) return
  origin.value = { taskId: task.id, filter: scheduleFilter.value }
  linkedCardId.value = cardForTask.get(task.id) ?? null
  // A new visit never inherits a reveal or open details from an earlier one.
  revealedCardId.value = null
  openDetails.value = new Set()
  view.value = 'board'
  await nextTick()
  const card = linkedCard.value
  if (card && matchesFilter(card) && board.value?.focusCard(card.id)) return
  // Hidden or missing: the notice explains why and holds the next step.
  if (linkedCardHidden.value) revealButton.value?.focus()
  else backButton.value?.focus()
}

async function revealCard(): Promise<void> {
  const card = linkedCard.value
  if (!card) return
  revealedCardId.value = card.id
  await nextTick()
  // Focuses the card's Move to… button and scrolls it into view.
  board.value?.focusCard(card.id)
}

async function endReveal(): Promise<void> {
  revealedCardId.value = null
  await nextTick()
  boardFilterControl.value?.focus()
}

async function backToSchedule(): Promise<void> {
  const from = origin.value
  revealedCardId.value = null
  linkedCardId.value = null
  view.value = 'schedule'
  if (!from) return
  scheduleFilter.value = from.filter
  await nextTick()
  // By ID, so a schedule reordered meanwhile still returns to the same task.
  gantt.value?.focusTask(from.taskId)
}

function toggleDetails(id: BoardCardId): void {
  const next = new Set(openDetails.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  openDetails.value = next
}

function setCardSelected(id: BoardCardId, selected: boolean): void {
  const next = new Set(selectedCards.value)
  if (selected) next.add(id)
  else next.delete(id)
  selectedCards.value = next
}

/*
 * The app's ordering rule over the full, unfiltered order: insert before the
 * named card, or after the last card in the column, shown or not.
 */
function applyMove(
  list: readonly Issue[],
  request: BoardMoveRequest,
): readonly Issue[] {
  const moving = list.find((issue) => issue.id === request.cardId)
  if (!moving) return list
  const rest = list.filter((issue) => issue.id !== request.cardId)
  const { placement } = request
  let at = rest.length
  if (placement.kind === 'before') {
    const anchor = rest.findIndex((issue) => issue.id === placement.cardId)
    if (anchor >= 0) at = anchor
  } else {
    rest.forEach((issue, index) => {
      if (issue.columnId === request.toColumnId) at = index + 1
    })
  }
  return [
    ...rest.slice(0, at),
    { ...moving, columnId: request.toColumnId },
    ...rest.slice(at),
  ]
}

async function requestMove(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 300))
  issues.value = applyMove(issues.value, request)
  return { status: 'accepted' }
}

/* ---- Changes from other people --------------------------------------- */

const linkedTitleChanged = computed(
  () =>
    issues.value.find((issue) => issue.id === 'card-214')?.title !==
    'Fix login',
)

/* The link is by ID, so it still resolves after the card is renamed. */
function teammateRenamesCard(): void {
  issues.value = issues.value.map((issue) =>
    issue.id === 'card-214'
      ? { ...issue, title: 'Fix login on Safari' }
      : issue,
  )
}

const scheduleReordered = computed(
  () => tasks.value.findIndex((task) => task.id === 'task-31') === 3,
)

/* Moves Fix login after Update docs while the planner is on the board. */
function teammateReordersSchedule(): void {
  if (scheduleReordered.value) return
  const moving = tasks.value.find((task) => task.id === 'task-31')
  if (!moving) return
  const rest = tasks.value.filter((task) => task.id !== 'task-31')
  const after = rest.findIndex((task) => task.id === 'task-33')
  tasks.value = [...rest.slice(0, after + 1), moving, ...rest.slice(after + 1)]
  board.value?.announce(
    'A teammate moved Fix login after Update docs in the schedule.',
  )
}
</script>

<template>
  <div class="round-trip ghost-themed-scope">
    <section
      v-if="view === 'schedule'"
      class="round-trip__view"
      aria-label="Schedule"
    >
      <div class="round-trip__toolbar">
        <GhostSegmentedControl
          v-model="scheduleFilter"
          size="sm"
          aria-label="Schedule filter"
        >
          <GhostSegmentedControlItem value="sprint"
            >This sprint</GhostSegmentedControlItem
          >
          <GhostSegmentedControlItem value="all"
            >All tasks</GhostSegmentedControlItem
          >
        </GhostSegmentedControl>
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          :aria-disabled="linkedTitleChanged ? 'true' : undefined"
          @click="teammateRenamesCard"
          >Teammate renames Maya's Fix login card</GhostButton
        >
      </div>
      <GhostGantt
        ref="gantt"
        v-model:selected="selectedTasks"
        class="round-trip-gantt"
        aria-label="Sprint schedule"
        :tasks="shownTasks"
        :range="range"
        :today="today"
        :zoomable="false"
      >
        <template #empty>No tasks match this filter.</template>
      </GhostGantt>
      <div class="round-trip__actions">
        <GhostButton
          size="sm"
          :disabled="!selectedTask"
          aria-describedby="round-trip-selected-task"
          @click="showOnBoard"
          >Show on board</GhostButton
        >
        <span id="round-trip-selected-task" class="round-trip__hint">{{
          selectedTask
            ? `Selected task: ${selectedTask.title}`
            : 'Select a task with Space to show its card.'
        }}</span>
      </div>
    </section>

    <section v-else class="round-trip__view" aria-label="Board">
      <div class="round-trip__toolbar">
        <GhostButton
          ref="backButton"
          variant="outline"
          tone="neutral"
          size="sm"
          @click="backToSchedule"
          >Back to schedule</GhostButton
        >
        <GhostSegmentedControl
          ref="boardFilterControl"
          v-model="boardFilter"
          size="sm"
          aria-label="Board filter"
        >
          <GhostSegmentedControlItem value="mine"
            >Assigned to me</GhostSegmentedControlItem
          >
          <GhostSegmentedControlItem value="all"
            >All cards</GhostSegmentedControlItem
          >
        </GhostSegmentedControl>
        <span class="round-trip__hint">Signed in as {{ people[me] }}</span>
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          :aria-disabled="scheduleReordered ? 'true' : undefined"
          @click="teammateReordersSchedule"
          >Teammate reorders the schedule</GhostButton
        >
      </div>

      <!-- The app's own explanation; the board knows only the cards it is given. -->
      <div v-if="showNotice" class="round-trip__notice" data-link-notice>
        <template v-if="!linkedCard">
          <p>The linked card no longer exists.</p>
        </template>
        <template v-else-if="linkedCardHidden">
          <p id="round-trip-hidden">
            {{ linkedCard.title }} is assigned to
            {{ people[linkedCard.assigneeId] }}, so the {{ filterLabel }}
            filter hides it.
          </p>
          <GhostButton
            ref="revealButton"
            size="sm"
            aria-describedby="round-trip-hidden"
            @click="revealCard"
            >Show card anyway</GhostButton
          >
        </template>
        <template v-else-if="revealedCardId">
          <p id="round-trip-revealed">
            {{ linkedCard.title }} is shown outside the {{ filterLabel }}
            filter.
          </p>
          <GhostButton
            variant="outline"
            tone="neutral"
            size="sm"
            aria-describedby="round-trip-revealed"
            @click="endReveal"
            >End reveal</GhostButton
          >
        </template>
      </div>

      <GhostBoard
        ref="board"
        class="round-trip__board"
        aria-label="Team board"
        :heading-level="2"
        :columns="columns"
        :cards="shownCards"
        :request-move="requestMove"
        :portal-to="portalHost ?? 'body'"
      >
        <template #card="{ card }">
          <div
            class="round-trip__card"
            :data-revealed="isRevealed(card) || undefined"
          >
            <span class="round-trip__title">{{ card.title }}</span>
            <span class="round-trip__meta">
              <GhostBadge tone="accent">{{
                people[card.assigneeId]
              }}</GhostBadge>
              <GhostBadge v-if="isRevealed(card)" tone="warning"
                >Shown outside filter</GhostBadge
              >
            </span>
            <span class="round-trip__card-actions">
              <label class="round-trip__select">
                <GhostCheckbox
                  size="sm"
                  :model-value="selectedCards.has(card.id)"
                  @update:model-value="
                    setCardSelected(card.id, $event === true)
                  "
                />
                Select<GhostVisuallyHidden>
                  {{ card.title }}</GhostVisuallyHidden
                >
              </label>
              <GhostButton
                variant="ghost"
                tone="neutral"
                size="sm"
                :aria-expanded="openDetails.has(card.id)"
                :aria-controls="`round-trip-details-${card.id}`"
                @click="toggleDetails(card.id)"
                >Details<GhostVisuallyHidden>
                  {{ card.title }}</GhostVisuallyHidden
                ></GhostButton
              >
            </span>
            <p
              v-show="openDetails.has(card.id)"
              :id="`round-trip-details-${card.id}`"
              class="round-trip__details"
            >
              {{ card.summary }}
            </p>
          </div>
        </template>
      </GhostBoard>
      <p class="round-trip__hint" data-selected-count>
        {{ selectedCards.size }} selected
      </p>
    </section>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<!--
  Unscoped: the board and the chart render their own parts, so those elements
  never carry this file's scoped attribute. The board's columns, cards and
  dialog come from the board recipe.
-->
<style>
.round-trip {
  display: grid;
  /* One shrinkable track, so the chart and board scroll inside themselves. */
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
}

.round-trip__view {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
}

.round-trip__toolbar,
.round-trip__actions,
.round-trip__notice,
.round-trip__meta,
.round-trip__card-actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.round-trip__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
  margin: 0;
}

.round-trip__notice {
  background: var(--ghost-surface-muted-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-muted);
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-text-default);
  font-size: var(--ghost-control-size-sm-font);
  padding: var(--ghost-space-inset-sm);
}

.round-trip__notice p {
  margin: 0;
}

.round-trip__board {
  --ghost-board-column-min-width: 13rem;
}

.round-trip__card {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
}

/* A revealed card is marked by its badge and an outline that needs no color. */
.round-trip__card[data-revealed] {
  outline: 2px dashed var(--ghost-status-warning-border);
  outline-offset: 2px;
}

.round-trip__title {
  color: var(--ghost-text-default);
  font-weight: 600;
}

.round-trip__select {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-control-size-sm-font);
  gap: var(--ghost-space-gap-xs);
}

.round-trip__details {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
  margin: 0;
}

/*
 * The read-only subset of the headless Gantt stylesheet in the
 * gantt/edit-dates example: table, divider, timeline, rows, bars and the
 * today marker. The chart publishes integer day offsets as custom
 * properties; these rules multiply them by --ghost-gantt-day-width and
 * --ghost-gantt-row-height. Its own class keeps these sizes from reaching
 * the Gantt examples' `.gantt-demo` charts, since example styles stay loaded
 * after client-side navigation.
 */
.round-trip-gantt {
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-row-height: 3rem;
  --round-trip-gantt-header-height: 3rem;
  /* Room before the first day and after the last. */
  --round-trip-gantt-gutter: 1.5rem;

  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  max-inline-size: 100%;
}

.round-trip-gantt [data-part='view'] {
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  /* Makes 1cqi one percent of the visible width. */
  container-type: inline-size;
  isolation: isolate;
  max-block-size: 28rem;
  overflow: auto;
}

.round-trip-gantt [data-part='body'] {
  display: flex;
  inline-size: max-content;
  min-inline-size: 100%;
}

.round-trip-gantt [data-part='treegrid'] {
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

.round-trip-gantt [data-part='divider'] {
  --round-trip-gantt-divider: var(--ghost-border-default, GrayText);

  background: linear-gradient(
      var(--round-trip-gantt-divider),
      var(--round-trip-gantt-divider)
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

.round-trip-gantt[data-gantt-split='chart'] [data-part='divider'] {
  margin-inline: 0 -1.5rem;
}

.round-trip-gantt[data-gantt-split='table'] [data-part='divider'] {
  margin-inline: -1.5rem 0;
}

.round-trip-gantt
  [data-part='divider']:is(:hover, :focus-visible, [data-dragging]) {
  --round-trip-gantt-divider: var(--ghost-focus-ring-color, Highlight);

  background-size: 4px 100%;
}

.round-trip-gantt [role='row'] {
  box-sizing: border-box;
  display: flex;
  inline-size: max-content;
  min-inline-size: 100%;
  position: relative;
}

/* A row and its bar are two elements, so both need the same fixed height. */
.round-trip-gantt :is([data-part='row'], [data-part='lane']) {
  --round-trip-gantt-fill: var(--ghost-surface-bg, Canvas);

  block-size: var(--ghost-gantt-row-height);
}

.round-trip-gantt [data-part='header'] {
  --round-trip-gantt-fill: var(--ghost-surface-muted-bg, Canvas);

  background-color: var(--round-trip-gantt-fill);
  block-size: var(--round-trip-gantt-header-height);
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
  box-sizing: border-box;
  font-weight: 600;
  inset-block-start: 0;
  position: sticky;
  z-index: 3;
}

.round-trip-gantt [role='row'] > * {
  align-items: center;
  background-color: var(--round-trip-gantt-fill);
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

.round-trip-gantt [data-part='row'] > * {
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
}

.round-trip-gantt [role='row'] > [data-part='title'] {
  flex: 1 0 auto;
  inline-size: 9rem;
  position: relative;
  translate: none;
  z-index: 1;
}

/* No task here has dependencies, so that column stays narrow. */
.round-trip-gantt [role='row'] > [data-part='dependencies'] {
  inline-size: 7rem;
}

.round-trip-gantt [data-part='table-scrollbar'] {
  background-color: var(--ghost-surface-bg, Canvas);
  inset-block-end: 0;
  overflow: auto hidden;
  position: sticky;
  z-index: 2;
}

.round-trip-gantt [data-part='row'] {
  outline: none;
}

.round-trip-gantt [data-gantt-focus]::after {
  border: solid var(--ghost-focus-ring-color, Highlight);
  border-width: 2px 0;
  content: '';
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: 2;
}

.round-trip-gantt :is([data-part='row'], [data-part='lane'])[data-selected] {
  --round-trip-gantt-fill: color-mix(
    in oklch,
    var(--ghost-action-primary-bg, Highlight)
      calc(100% * var(--ghost-state-mix-soft, 0.12)),
    var(--ghost-surface-bg, Canvas)
  );
}

.round-trip-gantt [data-part='row'] > [data-part='dependencies'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  line-height: 1.25;
}

.round-trip-gantt [data-part='timeline'] {
  flex: 1 0 auto;
  isolation: isolate;
  overflow: clip;
  padding-inline: var(--round-trip-gantt-gutter);
}

.round-trip-gantt [data-part='timeline'] > [data-part='header'] {
  margin-inline: calc(-1 * var(--round-trip-gantt-gutter));
}

.round-trip-gantt :is([data-gantt-month], [data-gantt-day]) {
  inline-size: calc(var(--ghost-gantt-days) * var(--ghost-gantt-day-width));
  inset-inline-start: calc(
    var(--round-trip-gantt-gutter) + var(--ghost-gantt-offset) *
      var(--ghost-gantt-day-width)
  );
  position: absolute;
  text-align: center;
}

.round-trip-gantt [data-gantt-month] {
  inset-block-start: 0.25rem;
  overflow: hidden;
  text-align: start;
  white-space: nowrap;
}

.round-trip-gantt [data-gantt-day] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  font-weight: 400;
  inset-block-end: 0.25rem;
}

.round-trip-gantt [data-part='plot'] {
  inline-size: calc(
    var(--ghost-gantt-range-days) * var(--ghost-gantt-day-width)
  );
  isolation: isolate;
  position: relative;
}

.round-trip-gantt :is([data-part='grid'], [data-part='links']) {
  inset: 0;
  position: absolute;
}

.round-trip-gantt [data-part='grid'] {
  background-image: linear-gradient(
    to right,
    var(--ghost-border-muted, GrayText) 1px,
    transparent 1px
  );
  background-size: var(--ghost-gantt-day-width) 100%;
}

.round-trip-gantt [data-part='today'] {
  border-inline-start: 2px solid var(--ghost-status-danger-fg, CanvasText);
  inset-block: 0;
  inset-inline-start: calc(
    (var(--ghost-gantt-offset) + 0.5) * var(--ghost-gantt-day-width)
  );
  position: absolute;
}

.round-trip-gantt [data-part='lane'] {
  position: relative;
}

.round-trip-gantt [data-part='lane']::before {
  background-color: var(--round-trip-gantt-fill);
  border-block-end: 1px solid var(--ghost-border-muted, GrayText);
  content: '';
  inset-block: 0;
  inset-inline: -100vw;
  position: absolute;
  z-index: -1;
}

.round-trip-gantt [data-part='bar'] {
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

@media (forced-colors: active) {
  .round-trip-gantt [data-part='bar'] {
    background-color: CanvasText;
    forced-color-adjust: none;
  }
}
</style>
