<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
} from '@ghostvue/themes'
import {
  GhostBoard,
  type BoardCard,
  type BoardCardId,
  type BoardColumn,
  type BoardExposed,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type BoardPlacement,
  type BoardPlacementContext,
} from '@ghostvue/vue'

/*
 * Sprint planning on the headless GhostBoard with themed card content. The
 * board only asks for moves. This page owns sprint membership and order,
 * each person's availability, milestone targets, and the backlog neighbor
 * it remembers so a returning issue can go back where it was.
 */

type PersonId = 'maya' | 'sam'

interface Issue extends BoardCard {
  /** `null` is unassigned work: it counts toward no one's hours. */
  readonly assigneeId: PersonId | null
  /** Estimated hours. */
  readonly estimate: number
  readonly milestoneId?: 'reporting-beta'
}

const people: Record<PersonId, string> = { maya: 'Maya', sam: 'Sam' }

interface Milestone {
  readonly title: string
  /** ISO calendar day. */
  readonly target: string
}

interface Sprint {
  readonly id: string
  readonly title: string
  /** ISO calendar day of the sprint's last day. */
  readonly ends: string
  /** Hours each person can take on this sprint. */
  readonly availability: Readonly<Record<PersonId, number>>
}

const milestones: Readonly<Record<'reporting-beta', Milestone>> = {
  'reporting-beta': { title: 'Reporting beta', target: '2027-06-12' },
}

const sprint: Sprint = {
  id: 's12',
  title: 'Sprint 12',
  ends: '2027-06-19',
  availability: { maya: 12, sam: 8 },
}

const columns: readonly BoardColumn[] = [
  { id: 'backlog', title: 'Backlog' },
  { id: sprint.id, title: sprint.title },
]

const issues = shallowRef<readonly Issue[]>([
  {
    id: 'csv',
    columnId: 'backlog',
    title: 'Add CSV export',
    assigneeId: 'maya',
    estimate: 4,
    milestoneId: 'reporting-beta',
  },
  {
    id: 'login',
    columnId: 'backlog',
    title: 'Fix login',
    assigneeId: 'sam',
    estimate: 3,
  },
  {
    id: 'docs',
    columnId: 'backlog',
    title: 'Update docs',
    assigneeId: null,
    estimate: 2,
  },
  {
    id: 'auth',
    columnId: sprint.id,
    title: 'Refactor auth',
    assigneeId: 'maya',
    estimate: 10,
  },
])

/*
 * The issue that followed each card in Backlog when it left, or `null` when
 * it was last. Only the ID is kept: whether that issue is still in Backlog
 * is checked when Move to… suggests a position, not when it is remembered.
 */
const formerNeighbors = shallowRef<
  ReadonlyMap<BoardCardId, BoardCardId | null>
>(new Map())

const board = useTemplateRef<BoardExposed>('board')
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "June 12". Targets are calendar days, so they are read as UTC dates. */
function formatDay(isoDay: string): string {
  return dateFormat.format(new Date(`${isoDay}T00:00:00Z`))
}

function hoursText(value: number): string {
  return `${String(value)} ${value === 1 ? 'hour' : 'hours'}`
}

/*
 * A milestone that falls before the sprint ends is flagged for review. The
 * issue might still land in time, so the page shows both dates and never
 * says it will miss the milestone.
 */
function dateReview(
  issue: Issue,
): { milestone: string; target: string; ends: string } | undefined {
  if (!issue.milestoneId) return undefined
  const milestone = milestones[issue.milestoneId]
  // ISO calendar days compare correctly as strings.
  if (milestone.target >= sprint.ends) return undefined
  return {
    milestone: milestone.title,
    target: formatDay(milestone.target),
    ends: formatDay(sprint.ends),
  }
}

function sprintHours(list: readonly Issue[], person: PersonId): number {
  return list
    .filter((issue) => issue.columnId === sprint.id)
    .filter((issue) => issue.assigneeId === person)
    .reduce((total, issue) => total + issue.estimate, 0)
}

interface WorkloadRow {
  readonly id: PersonId | 'unassigned'
  readonly owner: string
  readonly issues: readonly Issue[]
  readonly hours: number
  /** `null` for unassigned work, which has no availability. */
  readonly available: number | null
}

/* The sprint's workload, recomputed from the same records the board shows. */
const workload = computed<readonly WorkloadRow[]>(() => {
  const inSprint = issues.value.filter((issue) => issue.columnId === sprint.id)
  const rows: WorkloadRow[] = (Object.keys(people) as PersonId[]).map(
    (person) => ({
      id: person,
      owner: people[person],
      issues: inSprint.filter((issue) => issue.assigneeId === person),
      hours: sprintHours(issues.value, person),
      available: sprint.availability[person],
    }),
  )
  const unassigned = inSprint.filter((issue) => issue.assigneeId === null)
  rows.push({
    id: 'unassigned',
    owner: 'Unassigned work',
    issues: unassigned,
    hours: unassigned.reduce((total, issue) => total + issue.estimate, 0),
    available: null,
  })
  return rows
})

/* The app's ordering rule: insert before the named card, or after the column's last card. */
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
  const moved: Issue = { ...moving, columnId: request.toColumnId }
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

/* Remembers the Backlog neighbor of a card that leaves, and forgets it on return. */
function rememberNeighbor(request: BoardMoveRequest): void {
  const next = new Map(formerNeighbors.value)
  if (request.toColumnId === 'backlog') {
    next.delete(request.cardId)
  } else if (request.fromColumnId === 'backlog') {
    const backlog = issues.value.filter((issue) => issue.columnId === 'backlog')
    const index = backlog.findIndex((issue) => issue.id === request.cardId)
    // Already gone, for example moved by a teammate while this save was
    // pending: keep the history recorded when it actually left.
    if (index < 0) return
    next.set(request.cardId, backlog[index + 1]?.id ?? null)
  }
  formerNeighbors.value = next
}

async function requestMove(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 300))
  // Read the neighbor from the records before the move changes them.
  rememberNeighbor(request)
  issues.value = applyMove(issues.value, request)
  return { status: 'accepted' }
}

/*
 * Returning to Backlog suggests the remembered neighbor. The board checks the
 * suggestion when it is made: a neighbor that has left Backlog, or none at
 * all, falls back to End of column. Any other column uses the board's default.
 */
function suggestPlacement({
  card,
  toColumn,
}: BoardPlacementContext<Issue>): BoardPlacement | undefined {
  if (toColumn.id !== 'backlog' || card.columnId === 'backlog') return undefined
  const neighbor = formerNeighbors.value.get(card.id)
  return neighbor ? { kind: 'before', cardId: neighbor } : undefined
}

/*
 * Guidance before an issue joins the sprint. Going over availability is a
 * warning, not a block: the planner may accept the overage, and Cancel leaves
 * every record as it was. Reads `issues`, so the notice follows live changes.
 */
function describeMove(
  request: BoardMoveRequest,
  card: Issue,
): BoardMoveNotice | undefined {
  if (request.toColumnId !== sprint.id || request.fromColumnId === sprint.id) {
    return undefined
  }
  const sentences: string[] = []
  let tone: BoardMoveNotice['tone'] = 'info'
  if (card.assigneeId === null) {
    sentences.push(
      `${card.title} has no assignee, so it will be listed under Unassigned work.`,
    )
  } else {
    const name = people[card.assigneeId]
    const available = sprint.availability[card.assigneeId]
    const total = sprintHours(issues.value, card.assigneeId) + card.estimate
    const over = total - available
    if (over > 0) {
      tone = 'warning'
      sentences.push(
        `${name} would have ${String(total)} of ${hoursText(available)} this sprint (${hoursText(over)} over).`,
      )
    } else {
      sentences.push(
        `${name} would have ${String(total)} of ${hoursText(available)} this sprint.`,
      )
    }
  }
  const review = dateReview(card)
  if (review) {
    sentences.push(
      `Its ${review.milestone} milestone targets ${review.target}, and ${sprint.title} ends ${review.ends}. Review the dates.`,
    )
  }
  return { tone, message: sentences.join(' ') }
}

const loginInBacklog = computed(() =>
  issues.value.some(
    (issue) => issue.id === 'login' && issue.columnId === 'backlog',
  ),
)

/* A change from someone else: the board renders it and keeps focus by ID. */
function teammateStartsLogin(): void {
  const login = issues.value.find((issue) => issue.id === 'login')
  if (login?.columnId !== 'backlog') return
  const request: BoardMoveRequest = {
    cardId: 'login',
    fromColumnId: 'backlog',
    toColumnId: sprint.id,
    placement: { kind: 'end' },
  }
  // Same history as a planner's move, so Return to backlog… can suggest it.
  rememberNeighbor(request)
  issues.value = applyMove(issues.value, request)
  board.value?.announce(`A teammate moved Fix login to ${sprint.title}.`)
}

const workloadCaption = `${sprint.title} workload, ends ${formatDay(sprint.ends)}`

/* The card's milestone line; flagged only once the issue is in the sprint. */
function milestoneLine(
  issue: Issue,
): { text: string; review: boolean } | undefined {
  if (!issue.milestoneId) return undefined
  const milestone = milestones[issue.milestoneId]
  const review = issue.columnId === sprint.id ? dateReview(issue) : undefined
  if (review) {
    return {
      text: `${review.milestone} targets ${review.target}; ${sprint.title} ends ${review.ends}.`,
      review: true,
    }
  }
  return {
    text: `${milestone.title} targets ${formatDay(milestone.target)}.`,
    review: false,
  }
}

function ownerText(issue: Issue): string {
  return issue.assigneeId ? people[issue.assigneeId] : 'Unassigned'
}

function loadText(row: WorkloadRow): string {
  return row.available === null
    ? `${String(row.hours)} h`
    : `${String(row.hours)} of ${String(row.available)} h`
}
</script>

<template>
  <div class="sprint-plan ghost-themed-scope">
    <div class="sprint-plan__toolbar">
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        :aria-disabled="loginInBacklog ? undefined : 'true'"
        :data-state="loginInBacklog ? undefined : 'disabled'"
        @click="teammateStartsLogin"
        >Teammate moves Fix login to Sprint 12</GhostButton
      >
    </div>
    <GhostBoard
      ref="board"
      class="sprint-plan__board"
      aria-label="Sprint planning board"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :request-move="requestMove"
      :suggest-placement="suggestPlacement"
      :describe-move="describeMove"
      :portal-to="portalHost ?? 'body'"
      pointer-drag
    >
      <template #card="{ card, pending }">
        <GhostCard
          class="sprint-plan__card"
          :data-pending="pending || undefined"
        >
          <span class="sprint-plan__title">{{ card.title }}</span>
          <span class="sprint-plan__meta">
            <GhostBadge :tone="card.assigneeId ? 'accent' : 'neutral'">{{
              ownerText(card)
            }}</GhostBadge>
            <span class="sprint-plan__estimate">{{ card.estimate }} h</span>
          </span>
          <span
            v-if="milestoneLine(card)"
            class="sprint-plan__dates"
            :data-date-review="milestoneLine(card)?.review || undefined"
          >
            <GhostBadge v-if="milestoneLine(card)?.review" tone="warning"
              >Review dates</GhostBadge
            >
            <span>{{ milestoneLine(card)?.text }}</span>
          </span>
          <GhostDropdownMenu>
            <GhostDropdownMenuTrigger
              :as="GhostButton"
              variant="ghost"
              tone="neutral"
              size="sm"
              :aria-label="`More actions for ${card.title}`"
              >More</GhostDropdownMenuTrigger
            >
            <GhostDropdownMenuContent placement="bottom-start" :offset="4">
              <GhostDropdownMenuItem
                v-if="card.columnId === sprint.id"
                @select="board?.openMove(card.id, { toColumnId: 'backlog' })"
                >Return to backlog…</GhostDropdownMenuItem
              >
              <GhostDropdownMenuItem
                v-else
                @select="board?.openMove(card.id, { toColumnId: sprint.id })"
                >Plan for {{ sprint.title }}…</GhostDropdownMenuItem
              >
            </GhostDropdownMenuContent>
          </GhostDropdownMenu>
        </GhostCard>
      </template>
    </GhostBoard>
    <table class="sprint-plan__workload" data-workload>
      <caption>
        {{
          workloadCaption
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">Owner</th>
          <th scope="col">Issues</th>
          <th scope="col">Hours</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in workload" :key="row.id" :data-owner="row.id">
          <th scope="row">{{ row.owner }}</th>
          <td>
            {{
              row.issues.length
                ? row.issues.map((issue) => issue.title).join(', ')
                : 'None'
            }}
          </td>
          <td>
            <span class="sprint-plan__load">
              {{ loadText(row) }}
              <GhostBadge
                v-if="row.available !== null && row.hours > row.available"
                tone="danger"
                >{{ row.hours - row.available }} h over</GhostBadge
              >
            </span>
          </td>
        </tr>
      </tbody>
    </table>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<!--
  Unscoped: the board renders the cards, the move button and the dialog
  itself, so their elements never carry this file's scoped attribute.
-->
<style>
.sprint-plan {
  display: grid;
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.sprint-plan__toolbar {
  display: flex;
  justify-content: flex-end;
}

.sprint-plan__board [data-part='region'] {
  /* Contains the visually hidden text inside cards, so it scrolls with them. */
  position: relative;
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-auto-columns: minmax(13rem, 1fr);
  grid-auto-flow: column;
  overflow: auto;
  padding: var(--ghost-space-inset-2xs);
}

.sprint-plan__board [data-part='column'] {
  align-content: start;
  background: var(--ghost-surface-muted-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-muted);
  border-radius: var(--ghost-radius-lg);
  display: grid;
  gap: var(--ghost-space-gap-sm);
  padding: var(--ghost-space-inset-sm);
}

.sprint-plan__board [data-part='column-heading'] {
  align-items: baseline;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-control-size-md-font);
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
  margin: 0;
}

.sprint-plan__board [data-part='column-count'],
.sprint-plan__board [data-part='column-empty'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
  font-weight: normal;
}

.sprint-plan__board [data-part='cards'] {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.sprint-plan__board [data-part='card'] {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
  border-radius: var(--ghost-radius-md);
}

.sprint-plan__board [data-part='card-content'] {
  justify-self: stretch;
}

.sprint-plan__card {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
}

.sprint-plan__title {
  color: var(--ghost-text-default);
  font-weight: 600;
}

.sprint-plan__meta,
.sprint-plan__dates,
.sprint-plan__load {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.sprint-plan__estimate,
.sprint-plan__dates {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
}

.sprint-plan__board [data-part='move-status'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
}

.sprint-plan__board [data-move-error] [data-part='move-status'] {
  color: var(--ghost-text-danger);
}

/* The app's workload summary: a plain table that reads the same records. */
.sprint-plan__workload {
  border-collapse: collapse;
  color: var(--ghost-text-default);
  font-size: var(--ghost-control-size-sm-font);
  inline-size: 100%;
}

.sprint-plan__workload caption {
  font-size: var(--ghost-control-size-md-font);
  font-weight: 600;
  padding-block-end: var(--ghost-space-gap-xs);
  text-align: start;
}

.sprint-plan__workload th,
.sprint-plan__workload td {
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-muted);
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
  text-align: start;
}

.sprint-plan__workload thead th {
  color: var(--ghost-text-muted);
  font-weight: 600;
}

[data-board-part='dialog'] form {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

[data-board-part='move-error'] {
  border-color: var(--ghost-status-danger-border);
  color: var(--ghost-status-danger-fg);
}
/*
 * Pointer drag hooks, styled by this example until the board recipe styles
 * them: the dragged card follows the pointer with `translate`, and the drop
 * indicators are pseudo-elements that take no layout space.
 */
.sprint-plan__board [data-part='column'],
.sprint-plan__board [data-part='card'] {
  position: relative;
}

.sprint-plan__board [data-part='card'][data-dragging] {
  box-shadow: var(--ghost-elevation-3-shadow);
  cursor: grabbing;
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  z-index: 2;
}

.sprint-plan__board [data-part='column'][data-drop-target] {
  outline: var(--ghost-focus-ring-width) dashed var(--ghost-border-primary);
  outline-offset: calc(-1 * var(--ghost-focus-ring-width));
}

.sprint-plan__board [data-part='column'][data-drop-notice='warning'] {
  outline-color: var(--ghost-status-warning-border);
}

.sprint-plan__board [data-drop-before]::before,
.sprint-plan__board [data-part='column'][data-drop-end]::after {
  border-block-start: var(--ghost-focus-ring-width) solid
    var(--ghost-border-primary);
  content: '';
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

.sprint-plan__board [data-drop-before]::before {
  inset-block-start: calc(-0.5 * var(--ghost-space-gap-sm) - 1px);
}

.sprint-plan__board [data-part='column'][data-drop-end]::after {
  inset-block-end: var(--ghost-space-inset-xs);
  inset-inline: var(--ghost-space-inset-sm);
}

/* While dragging, the notice tone wins over a late rejection's styling. */
.sprint-plan__board [data-drop-notice='warning'] [data-part='move-status'] {
  color: var(--ghost-status-warning-fg);
}

.sprint-plan__board [data-drop-notice='info'] [data-part='move-status'] {
  color: var(--ghost-status-info-fg);
}

@media (forced-colors: active) {
  .sprint-plan__board [data-part='column'][data-drop-target] {
    outline-color: Highlight;
  }

  .sprint-plan__board [data-drop-before]::before,
  .sprint-plan__board [data-part='column'][data-drop-end]::after {
    border-color: Highlight;
  }
}
</style>
