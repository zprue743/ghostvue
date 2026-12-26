<script setup lang="ts">
import '@ghostvue/themes/recipes/bar-chart.css'
import '@ghostvue/themes/recipes/board.css'
import '@ghostvue/themes/recipes/gantt.css'
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
} from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostBarChart,
  GhostBoard,
  GhostGantt,
  type BarChartExposed,
  type BoardCard,
  type BoardExposed,
  type GanttExposed,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * One list of issues in a chart, on a board and in a schedule. The components
 * know nothing of each other. The page keeps three things apart:
 *
 * - The address says what is shown: the view, the filter and the issue by ID.
 *   It could be sent to someone else.
 * - The history entry also keeps what only matters to this person on the way
 *   back: the selection and the scroll position.
 * - The server says which issues there are.
 */

/* ---- History ---------------------------------------------------------- */

type View = 'chart' | 'board' | 'schedule'
type Filter = 'mine' | 'all'

interface Address {
  readonly view: View
  readonly filter: Filter
  readonly issue?: string | undefined
}

interface Entry {
  readonly address: Address
  readonly selected: readonly string[]
  readonly scroll?: { readonly left: number; readonly top: number } | undefined
}

interface EntryHistory {
  /** The entry of the current address. */
  readonly entry: Entry
  push: (entry: Entry) => void
  replace: (entry: Entry) => void
  /** Calls back after Back and Forward. Returns how to stop. */
  listen: (moved: () => void) => () => void
}

/*
 * Without the browser's history, this example keeps one of its own, so that it
 * leaves the address of this page alone.
 */
const props = withDefaults(
  defineProps<{ history?: EntryHistory | undefined }>(),
  {
    history: undefined,
  },
)

const start: Entry = {
  address: { view: 'chart', filter: 'all' },
  selected: [],
}
const entries = shallowRef<readonly Entry[]>([start])
const position = ref(0)
let moved: (() => void) | undefined
const ownHistory = {
  get entry() {
    return entries.value[position.value] ?? start
  },
  push(entry: Entry) {
    entries.value = [...entries.value.slice(0, position.value + 1), entry]
    position.value += 1
  },
  replace(entry: Entry) {
    entries.value = entries.value.map((old, index) =>
      index === position.value ? entry : old,
    )
  },
  listen(callback: () => void) {
    moved = callback
    return () => {
      moved = undefined
    }
  },
}
const visits: EntryHistory = props.history ?? ownHistory

function go(delta: -1 | 1): void {
  if (!entries.value[position.value + delta]) return
  position.value += delta
  moved?.()
}

/** Looks disabled, and keeps focus, which a disabled button would drop. */
const disabledIf = (isDisabled: boolean) =>
  isDisabled
    ? { 'aria-disabled': 'true' as const, 'data-state': 'disabled' }
    : {}

/* ---- Server ----------------------------------------------------------- */

interface Issue {
  readonly id: string
  readonly title: string
  readonly status: 'todo' | 'doing'
  readonly mine: boolean
  readonly hours: number
  /** Days in June 2027. */
  readonly start: number
  readonly finish: number
  /** Not for this person. The server never sends it. */
  readonly restricted?: boolean
}

let stored: readonly Issue[] = [
  // Two issues have the same title, so only the ID tells them apart.
  {
    id: 'i-1',
    title: 'Fix login',
    status: 'todo',
    mine: false,
    hours: 6,
    start: 7,
    finish: 9,
  },
  {
    id: 'i-2',
    title: 'Update docs',
    status: 'todo',
    mine: true,
    hours: 4,
    start: 8,
    finish: 10,
  },
  {
    id: 'i-3',
    title: 'Audit log',
    status: 'todo',
    mine: false,
    hours: 14,
    start: 14,
    finish: 18,
  },
  {
    id: 'i-4',
    title: 'Refactor auth',
    status: 'todo',
    mine: true,
    hours: 9,
    start: 15,
    finish: 17,
  },
  {
    id: 'i-5',
    title: 'CSV export',
    status: 'doing',
    mine: true,
    hours: 11,
    start: 9,
    finish: 14,
  },
  {
    id: 'i-6',
    title: 'Billing review',
    status: 'doing',
    mine: false,
    hours: 3,
    start: 7,
    finish: 8,
  },
  {
    id: 'i-7',
    title: 'Fix login',
    status: 'doing',
    mine: true,
    hours: 5,
    start: 16,
    finish: 18,
  },
  {
    id: 'i-8',
    title: 'Security report',
    status: 'todo',
    mine: false,
    hours: 8,
    start: 21,
    finish: 24,
    restricted: true,
  },
]

interface Answer {
  readonly issues: readonly Issue[]
  /** The issue of the address, also when the filter leaves it out. */
  readonly issue: Issue | undefined
  /** Which of the selected issues are no longer there for this person. */
  readonly gone: readonly string[]
}

function answer(
  { filter, issue }: Address,
  selection: readonly string[],
): Answer {
  const allowed = stored.filter(({ restricted }) => !restricted)
  return {
    issues: allowed.filter(({ mine }) => filter === 'all' || mine),
    issue: allowed.find(({ id }) => id === issue),
    gone: selection.filter((entry) => !allowed.some(({ id }) => id === entry)),
  }
}

/* Stands in for a request. All issues take longer than a person's own. */
async function load(
  address: Address,
  selection: readonly string[],
): Promise<Answer> {
  const result = answer(address, selection)
  await new Promise((resolve) =>
    setTimeout(resolve, address.filter === 'all' ? 600 : 150),
  )
  return result
}

/* ---- Page ------------------------------------------------------------- */

/** What was asked for. The controls follow it at once. */
const asked = shallowRef(visits.entry.address)
/** What is on the screen: an address and its answer, always changed together. */
const page = shallowRef({ address: asked.value, ...answer(asked.value, []) })
const selected = shallowRef(visits.entry.selected)
const loading = ref(false)
/** The last request failed, so the page still shows an earlier answer. */
const failed = ref(false)

const heading = useTemplateRef<HTMLElement>('heading')
const content = useTemplateRef<HTMLElement>('content')
const showAll = useTemplateRef<{ focus: () => void }>('showAll')
const chart = useTemplateRef<BarChartExposed>('chart')
const board = useTemplateRef<BoardExposed>('board')
const gantt = useTemplateRef<GanttExposed>('gantt')

const viewNames: Record<View, string> = {
  chart: 'Chart',
  board: 'Board',
  schedule: 'Schedule',
}

const isHidden = computed(() => {
  const { issue, issues } = page.value
  return issue !== undefined && !issues.includes(issue)
})
/* Removed and not allowed read the same, or the text would tell that it exists. */
const isGone = computed(
  () => page.value.address.issue !== undefined && !page.value.issue,
)

/** The part of the view that scrolls. The chart has none. */
const scroller = () =>
  content.value?.querySelector('[data-part="region"], [data-part="treegrid"]')

/** The current entry is already another one than the page shows. */
const isBehind = computed(() => loading.value || failed.value)

/** Writes the selection and the scroll position into the current entry. */
function remember(): void {
  if (isBehind.value) return
  const element = scroller()
  visits.replace({
    address: page.value.address,
    selected: selected.value,
    scroll: element
      ? { left: element.scrollLeft, top: element.scrollTop }
      : undefined,
  })
}

let scrollTimer: ReturnType<typeof setTimeout> | undefined
function onScroll(): void {
  clearTimeout(scrollTimer)
  scrollTimer = setTimeout(remember, 100)
}

function select(ids: readonly string[]): void {
  selected.value = ids
  remember()
}

let latest = 0
let tryAgain: (() => void) | undefined

/**
 * Loads what the current entry asks for, and then changes the page in one go.
 * Focus goes last, because it needs the new view on the screen.
 */
async function show(focus: 'move' | 'keep', back = false): Promise<void> {
  const { address, selected: kept, scroll } = visits.entry
  asked.value = address
  loading.value = true
  latest += 1
  const request = latest
  const result = await load(address, back ? kept : selected.value).catch(
    () => undefined,
  )
  // Another request has started since, so this answer is too late.
  if (request !== latest) return
  loading.value = false
  failed.value = !result
  if (!result) {
    tryAgain = () => void show('move', back)
    return
  }
  page.value = { address, ...result }
  selected.value = (back ? kept : selected.value).filter(
    (id) => !result.gone.includes(id),
  )
  await nextTick()
  if (request !== latest) return
  // Someone may have selected issues in the old view while this one loaded.
  if (!back) remember()
  if (focus === 'keep') return
  if (focusIssue(address)) return
  if (isHidden.value) showAll.value?.focus()
  else heading.value?.focus({ preventScroll: true })
  // Only now: showing the issue is worth more than the old scroll position.
  if (back && scroll) scroller()?.scrollTo(scroll)
}

/** `false` when the view does not have the issue. */
function focusIssue({ view, issue }: Address): boolean {
  if (issue === undefined) return false
  const exposed = { chart, board, schedule: gantt }[view].value
  if (!exposed) return false
  if ('focusPoint' in exposed)
    return exposed.focusPoint({ seriesKey: 'hours', pointKey: issue })
  if ('focusCard' in exposed) return exposed.focusCard(issue)
  return exposed.focusTask(issue)
}

function open(to: Partial<Address>, focus: 'move' | 'keep'): void {
  remember()
  visits.push({
    address: { ...visits.entry.address, ...to },
    selected: selected.value,
  })
  void show(focus)
}

/**
 * Opens an issue in another view. Back returns to it in this one. Not while the
 * next view loads or has failed to: this one has then been left, so Back could
 * not return to it.
 */
function openIssue(view: View, issue: Issue): void {
  if (isBehind.value) return
  page.value = {
    ...page.value,
    address: { ...page.value.address, issue: issue.id },
    issue,
  }
  open({ view, issue: issue.id }, 'move')
}

let stopListening: (() => void) | undefined
onMounted(() => {
  stopListening = visits.listen(() => void show('move', true))
  const { address, scroll } = visits.entry
  // A link or a reload that names an issue goes to it. Otherwise focus stays.
  if (address.issue !== undefined) void show('move', true)
  else if (scroll) scroller()?.scrollTo(scroll)
})
onBeforeUnmount(() => {
  stopListening?.()
  clearTimeout(scrollTimer)
  latest += 1
})

/* ---- The same issues for each component ------------------------------- */

const points = computed(() =>
  page.value.issues.map(({ id, title }) => ({ key: id, label: title })),
)
const series = computed(() => [
  {
    key: 'hours',
    label: 'Hours left',
    values: page.value.issues.map(({ id, hours }) => ({
      pointKey: id,
      value: hours,
    })),
  },
])

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
]
const cards = computed(() =>
  page.value.issues.map((issue): BoardCard & { issue: Issue } => ({
    id: issue.id,
    title: issue.title,
    columnId: issue.status,
    issue,
  })),
)

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(7), finish: day(25) }
const tasks = computed(() =>
  page.value.issues.map(({ id, title, start, finish }): GanttTask => ({
    id,
    title,
    schedule: { kind: 'span', start: day(start), finish: day(finish) },
  })),
)

function openPoint(id: string): void {
  const issue = page.value.issues.find((entry) => entry.id === id)
  if (issue) openIssue('board', issue)
}

function toggle(id: string, on: boolean): void {
  const others = selected.value.filter((entry) => entry !== id)
  select(on ? [...others, id] : others)
}

/* ---- What other people do --------------------------------------------- */

function change(edit: (issues: readonly Issue[]) => readonly Issue[]): void {
  stored = edit(stored)
  void show('keep')
}

const linked = computed(() => page.value.issue)

function renameAndMove(): void {
  if (!linked.value) return
  const { id } = linked.value
  change((issues) => [
    ...issues.filter((issue) => issue.id !== id),
    ...issues
      .filter((issue) => issue.id === id)
      .map((issue) => ({ ...issue, title: `${issue.title} on Safari` })),
  ])
}

function remove(): void {
  if (!linked.value) return
  const { id } = linked.value
  change((issues) => issues.filter((issue) => issue.id !== id))
}
</script>

<template>
  <div class="views ghost-themed-scope">
    <div v-if="!history" class="views__row">
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        v-bind="disabledIf(position === 0)"
        @click="go(-1)"
        >Back</GhostButton
      >
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        v-bind="disabledIf(position === entries.length - 1)"
        @click="go(1)"
        >Forward</GhostButton
      >
      <code class="views__address"
        >/{{ asked.view }}?filter={{ asked.filter
        }}{{ asked.issue ? `&issue=${asked.issue}` : '' }}</code
      >
    </div>

    <div class="views__row">
      <nav class="views__row" aria-label="Views">
        <GhostButton
          v-for="(name, view) in viewNames"
          :key="view"
          size="sm"
          :variant="asked.view === view ? 'solid' : 'outline'"
          tone="neutral"
          :aria-current="asked.view === view ? 'page' : undefined"
          @click="open({ view }, 'move')"
          >{{ name }}</GhostButton
        >
      </nav>
      <GhostSegmentedControl
        size="sm"
        aria-label="Filter"
        :model-value="asked.filter"
        @update:model-value="open({ filter: $event as Filter }, 'keep')"
      >
        <GhostSegmentedControlItem value="all"
          >All issues</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="mine"
          >My issues</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>

    <section
      ref="content"
      class="views__content"
      aria-labelledby="views-heading"
      :aria-busy="loading"
      @scroll.capture.passive="onScroll"
    >
      <!-- Takes focus when the issue is gone, so it is read with the reason. -->
      <h2
        id="views-heading"
        ref="heading"
        class="views__heading"
        tabindex="-1"
        aria-describedby="views-status"
      >
        {{ viewNames[page.address.view] }}
      </h2>
      <div class="views__row">
        <p id="views-status" class="views__status" role="status">
          <template v-if="failed"
            >The server did not respond. Still showing
            {{ viewNames[page.address.view] }} from before.</template
          >
          <template v-else-if="isGone"
            >This issue is not available. It was removed, or you have no access
            to it.</template
          >
          <template v-else-if="isHidden"
            >{{ page.issue?.title }} is not one of your issues, so the filter
            hides it.</template
          >
          <template v-else
            >{{ page.issues.length }} issues,
            {{ selected.length }} selected</template
          >
        </p>
        <!-- Stays until an answer comes, so that it keeps focus. -->
        <GhostButton v-if="failed" size="sm" @click="tryAgain?.()"
          >Try again</GhostButton
        >
        <GhostButton
          v-else-if="isHidden"
          ref="showAll"
          size="sm"
          aria-describedby="views-status"
          @click="open({ filter: 'all' }, 'move')"
          >Show all issues</GhostButton
        >
      </div>

      <GhostBarChart
        v-if="page.address.view === 'chart'"
        ref="chart"
        label="Hours left by issue"
        :points="points"
        :series="series"
        orientation="horizontal"
        value-label="Hours"
        :activatable="true"
        :style="{ '--ghost-bar-chart-rows': points.length }"
        @activate="openPoint($event.point.key)"
      />
      <GhostBoard
        v-else-if="page.address.view === 'board'"
        ref="board"
        aria-label="Issues by status"
        :heading-level="3"
        :columns="columns"
        :cards="cards"
      >
        <template #card="{ card }">
          <div class="views__card">
            <label class="views__select">
              <GhostCheckbox
                :model-value="selected.includes(card.id)"
                @update:model-value="toggle(card.id, $event === true)"
              />
              {{ card.title }}
            </label>
            <GhostButton
              size="sm"
              variant="ghost"
              tone="neutral"
              :aria-label="`Show in schedule: ${card.title}`"
              @click="openIssue('schedule', card.issue)"
              >Show in schedule</GhostButton
            >
          </div>
        </template>
      </GhostBoard>
      <GhostGantt
        v-else
        ref="gantt"
        aria-label="Issues by date"
        :tasks="tasks"
        :range="range"
        :style="{ '--ghost-gantt-row-height': '3.5rem' }"
        selection-mode="multiple"
        :selected="selected"
        @update:selected="select($event)"
      />
    </section>

    <div class="views__row" role="group" aria-label="Try what can go wrong">
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        v-bind="disabledIf(!linked)"
        @click="renameAndMove"
        >Rename and move the issue</GhostButton
      >
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        v-bind="disabledIf(!linked)"
        @click="remove"
        >Remove the issue</GhostButton
      >
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        @click="open({ issue: 'i-8' }, 'move')"
        >Open a link to a restricted issue</GhostButton
      >
    </div>
  </div>
</template>

<style scoped>
.views,
.views__content {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* One shrinkable track, so the board and the schedule scroll inside. */
  grid-template-columns: minmax(0, 1fr);
}

.views__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.views__address,
.views__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}

.views__heading {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  margin: 0;
}

.views__card {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
}

.views__select {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

/* Low enough to scroll, which shows that Back restores the place. */
.views__content :deep([data-part='region']),
.views__content :deep([data-part='treegrid']) {
  max-block-size: 18rem;
}
</style>
