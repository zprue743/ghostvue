<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardColumnId,
  type BoardExposed,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * Manual fixture for GhostBoard (docs/components/board-spec.md, "Documentation
 * plan"): external reorders, a removed anchor, a slow save closed with
 * Escape, and out-of-order outcomes. Every request waits in the list below
 * until it is accepted or rejected, so a request can stay outstanding while
 * focus moves elsewhere and outcomes can settle in any order.
 */

interface Issue extends BoardCard {
  readonly link?: boolean
}

const columns = shallowRef<readonly BoardColumn[]>([
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Shipped' },
])

const initialIssues = (): Issue[] => [
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export' },
  { id: 'login', columnId: 'todo', title: 'Fix login', link: true },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
]

const issues = shallowRef<readonly Issue[]>(initialIssues())
const animate = shallowRef(false)
const bound = shallowRef(true)
/* Pointer drag fixtures (spec "Pointer drag amendment", browser tests). */
const notice = shallowRef(false)
const rtl = shallowRef(false)
const constrained = shallowRef(false)
const ancestor = shallowRef(false)
const clicks = shallowRef<readonly string[]>([])
/* App-owned column order, changed from a control in the column heading. */
const headingControls = shallowRef(false)
/* Collapsed columns (spec "Collapsed columns"); Shipped starts collapsed. */
const collapsing = shallowRef<'off' | 'controlled' | 'uncontrolled'>('off')
const collapsedColumns = shallowRef<readonly BoardColumnId[]>(['done'])
const optimistic = shallowRef(false)
const collapseProps = computed(() => {
  if (collapsing.value === 'controlled') {
    return {
      collapsedColumns: collapsedColumns.value,
      'onUpdate:collapsedColumns': (next: readonly BoardColumnId[]) => {
        collapsedColumns.value = next
      },
    }
  }
  return collapsing.value === 'uncontrolled'
    ? { defaultCollapsedColumns: ['done'] }
    : {}
})
const board = useTemplateRef<BoardExposed>('board')

interface Waiting {
  readonly key: number
  readonly request: BoardMoveRequest
  readonly settle: (outcome: BoardMoveOutcome) => void
}

const waiting = shallowRef<readonly Waiting[]>([])
let keys = 0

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

function requestMove(request: BoardMoveRequest): Promise<BoardMoveOutcome> {
  // An optimistic app shows the card in its new place before the outcome.
  if (optimistic.value) issues.value = applyMove(issues.value, request)
  return new Promise((resolve) => {
    keys += 1
    waiting.value = [...waiting.value, { key: keys, request, settle: resolve }]
  })
}

function describe(request: BoardMoveRequest): string {
  const placement =
    request.placement.kind === 'end'
      ? 'end'
      : `before ${request.placement.cardId}`
  return `${request.cardId}: ${request.fromColumnId} → ${request.toColumnId}, ${placement}`
}

function finish(entry: Waiting, accept: boolean): void {
  waiting.value = waiting.value.filter((item) => item.key !== entry.key)
  if (accept) {
    // Records first, in the same tick as the outcome.
    if (!optimistic.value) {
      issues.value = applyMove(issues.value, entry.request)
    }
    entry.settle({ status: 'accepted' })
  } else {
    entry.settle({
      status: 'rejected',
      message: `${entry.request.cardId} could not be moved.`,
    })
  }
}

function teammateMovesDocs(): void {
  issues.value = applyMove(issues.value, {
    cardId: 'docs',
    fromColumnId: 'todo',
    toColumnId: 'done',
    placement: { kind: 'end' },
  })
}

function reverseTodo(): void {
  const todo = issues.value.filter((issue) => issue.columnId === 'todo')
  const reversed = [...todo].reverse()
  let next = 0
  issues.value = issues.value.map((issue) =>
    issue.columnId === 'todo' ? (reversed[next++] ?? issue) : issue,
  )
}

function removeCard(id: string): void {
  issues.value = issues.value.filter((issue) => issue.id !== id)
}

function lockCsv(): void {
  issues.value = issues.value.map((issue) =>
    issue.id === 'csv' ? { ...issue, movable: false } : issue,
  )
}

/* A work-in-progress warning for In progress, so a drag shows a notice. */
function describeNotice(
  request: BoardMoveRequest,
): BoardMoveNotice | undefined {
  if (request.toColumnId !== 'doing' || request.fromColumnId === 'doing') {
    return undefined
  }
  const count = issues.value.filter(
    (issue) => issue.columnId === 'doing',
  ).length
  return {
    tone: 'warning',
    message: `In progress would have ${String(count + 1)} cards (limit 1).`,
  }
}

function moveColumnLeft(id: string): void {
  const next = [...columns.value]
  const from = next.findIndex((column) => column.id === id)
  if (from < 1) return
  next.splice(from - 1, 0, ...next.splice(from, 1))
  columns.value = next
}

function collapseColumn(id: string): void {
  collapsedColumns.value = [...collapsedColumns.value, id]
}

function removeShippedColumn(): void {
  columns.value = columns.value.filter((column) => column.id !== 'done')
}

function reset(): void {
  issues.value = initialIssues()
  columns.value = [
    { id: 'triage', title: 'Triage' },
    { id: 'todo', title: 'To do' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Shipped' },
  ]
  for (const entry of waiting.value) {
    entry.settle({ status: 'rejected', message: 'Reset.' })
  }
  waiting.value = []
}

/* Delayed by a click on purpose: open a dialog or focus a card first. */
function later(action: () => void): void {
  setTimeout(action, 1500)
}

const requestMoveProp = computed(() => (bound.value ? requestMove : undefined))

/*
 * Performance fixture (spec "Performance"): 8 columns and 480 cards, one
 * column of 300 and one empty, with 20 cards that cannot move. Rendered
 * only on demand so the reference page stays light.
 */
const showPerformance = shallowRef(false)
const performanceColumns: readonly BoardColumn[] = Array.from(
  { length: 8 },
  (_, i) => ({ id: `p${String(i)}`, title: `Lane ${String(i + 1)}` }),
)
const sizes = [300, 60, 40, 30, 20, 20, 10, 0]
const performanceCards = shallowRef<readonly Issue[]>(
  sizes.flatMap((size, column) =>
    Array.from({ length: size }, (_, i) => {
      const n = i + 1
      const id = `p${String(column)}-${String(n)}`
      return {
        id,
        columnId: `p${String(column)}`,
        title:
          column === 0
            ? `Ticket-${String(n)}`
            : `Task-${String(column + 1)}.${String(n)}`,
        movable: !(column === 1 && n <= 20),
      }
    }),
  ),
)

function acceptPerformanceMove(request: BoardMoveRequest): BoardMoveOutcome {
  performanceCards.value = applyMove(performanceCards.value, request)
  return { status: 'accepted' }
}
</script>

<template>
  <section
    id="board-reference"
    class="board-reference"
    aria-labelledby="board-reference-title"
  >
    <h2 id="board-reference-title">Board</h2>
    <div class="board-reference__controls">
      <label
        ><input v-model="animate" type="checkbox" data-board-animate />
        moveTransition</label
      >
      <label
        ><input v-model="bound" type="checkbox" data-board-bound /> requestMove
        bound</label
      >
      <button type="button" data-board-action="docs" @click="teammateMovesDocs">
        Teammate ships Update docs
      </button>
      <button
        type="button"
        data-board-action="docs-later"
        @click="later(teammateMovesDocs)"
      >
        …in 1.5 s
      </button>
      <button type="button" data-board-action="reverse" @click="reverseTodo">
        Reverse To do
      </button>
      <button
        type="button"
        data-board-action="remove-csv"
        @click="removeCard('csv')"
      >
        Remove Add CSV export
      </button>
      <button
        type="button"
        data-board-action="remove-login"
        @click="removeCard('login')"
      >
        Remove Fix login
      </button>
      <button
        type="button"
        data-board-action="remove-vue"
        @click="removeCard('vue')"
      >
        Remove Upgrade Vue
      </button>
      <button type="button" data-board-action="lock-csv" @click="lockCsv">
        Make Add CSV export read-only
      </button>
      <button
        type="button"
        data-board-action="remove-done"
        @click="removeShippedColumn"
      >
        Remove Shipped column
      </button>
      <button
        type="button"
        data-board-action="remove-done-later"
        @click="later(removeShippedColumn)"
      >
        Remove Shipped column in 1.5 s
      </button>
      <label
        ><input v-model="notice" type="checkbox" data-board-notice />
        describeMove</label
      >
      <label><input v-model="rtl" type="checkbox" data-board-rtl /> RTL</label>
      <label
        ><input v-model="constrained" type="checkbox" data-board-constrained />
        Constrained region</label
      >
      <label
        ><input v-model="ancestor" type="checkbox" data-board-ancestor />
        Ancestor scroller</label
      >
      <label
        ><input
          v-model="headingControls"
          type="checkbox"
          data-board-heading-controls
        />
        Column heading controls</label
      >
      <label
        >Collapsing
        <select v-model="collapsing" data-board-collapsing>
          <option value="off">off</option>
          <option value="controlled">controlled</option>
          <option value="uncontrolled">uncontrolled</option>
        </select></label
      >
      <button
        type="button"
        data-board-action="collapse-triage"
        @click="collapseColumn('triage')"
      >
        Collapse Triage
      </button>
      <button
        type="button"
        data-board-action="collapse-todo"
        @click="collapseColumn('todo')"
      >
        Collapse To do
      </button>
      <label
        ><input v-model="optimistic" type="checkbox" data-board-optimistic />
        Optimistic moves</label
      >
      <button type="button" data-board-action="reset" @click="reset">
        Reset board
      </button>
      <label
        ><input
          v-model="showPerformance"
          type="checkbox"
          data-board-performance
        />
        Performance board</label
      >
    </div>
    <ol class="board-reference__requests" aria-label="Outstanding requests">
      <li v-for="entry in waiting" :key="entry.key" data-board-request>
        <span data-board-request-text>{{ describe(entry.request) }}</span>
        <button type="button" data-board-accept @click="finish(entry, true)">
          Accept {{ entry.request.cardId }}
        </button>
        <button type="button" data-board-reject @click="finish(entry, false)">
          Reject {{ entry.request.cardId }}
        </button>
      </li>
    </ol>
    <p data-board-card-clicks>{{ clicks.join(', ') }}</p>
    <div
      :class="{ 'board-reference__ancestor': ancestor }"
      data-board-ancestor-scroller
    >
      <div :dir="rtl ? 'rtl' : undefined">
        <GhostBoard
          ref="board"
          :key="collapsing"
          v-bind="collapseProps"
          :class="[
            'board-reference__board',
            { 'board-reference__board--constrained': constrained },
          ]"
          aria-label="Reference board"
          pointer-drag
          :columns="columns"
          :cards="issues"
          :request-move="requestMoveProp"
          :describe-move="notice ? describeNotice : undefined"
          :move-transition="animate ? 'board-reference' : undefined"
        >
          <template v-if="headingControls" #columnHeading="{ column }">
            {{ column.title }}
            <button type="button" @click="moveColumnLeft(column.id)">
              Move {{ column.title }} left
            </button>
          </template>
          <template #card="{ card }">
            <!-- A slot click handler: a drag never runs it. -->
            <span
              data-board-card-title
              @click="clicks = [...clicks, card.title]"
              >{{ card.title }}</span
            >
            <a v-if="card.link" :href="`#issue-${card.id}`" data-board-card-link
              >Open {{ card.title }}</a
            >
          </template>
        </GhostBoard>
      </div>
      <div v-if="ancestor" class="board-reference__spacer" />
    </div>
    <GhostBoard
      v-if="showPerformance"
      class="board-reference__board"
      aria-label="Performance board"
      pointer-drag
      :columns="performanceColumns"
      :cards="performanceCards"
      :request-move="acceptPerformanceMove"
    />
    <button
      type="button"
      data-board-action="announce"
      @click="board?.announce('Board synced.')"
    >
      Announce board sync
    </button>
  </section>
</template>

<style>
.board-reference__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.board-reference__board [data-part='region'] {
  /* Contains the visually hidden text inside cards, so it scrolls with them. */
  position: relative;
  display: grid;
  gap: 0.75rem;
  grid-auto-columns: minmax(11rem, 1fr);
  grid-auto-flow: column;
  overflow: auto;
}

.board-reference__board [data-part='cards'] {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding-inline-start: 1.25rem;
}

.board-reference__board [data-part='card'] {
  border: 1px solid GrayText;
  display: grid;
  gap: 0.25rem;
  justify-items: start;
  padding: 0.5rem;
}

/* Example-owned styling of the pointer drag hooks. */
.board-reference__board [data-part='column'] {
  position: relative;
}

.board-reference__board [data-part='card'] {
  position: relative;
}

.board-reference__board [data-part='card'][data-dragging] {
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  background: Canvas;
  box-shadow: 0 2px 8px rgb(0 0 0 / 30%);
  z-index: 1;
}

.board-reference__board [data-part='column'][data-drop-target] {
  outline: 2px dashed Highlight;
}

.board-reference__board [data-drop-notice='warning'] {
  outline-color: Mark;
}

.board-reference__board [data-drop-before]::before,
.board-reference__board [data-part='column'][data-drop-end]::after {
  border-block-start: 3px solid Highlight;
  content: '';
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

.board-reference__board [data-drop-before]::before {
  inset-block-start: -0.35rem;
}

.board-reference__board [data-part='column'][data-drop-end]::after {
  inset-block-end: 0.25rem;
}

.board-reference__board--constrained {
  max-inline-size: 26rem;
}

.board-reference__board--constrained [data-part='region'] {
  max-block-size: 11rem;
}

.board-reference__ancestor {
  max-block-size: 20rem;
  overflow: auto;
}

.board-reference__spacer {
  block-size: 40rem;
}

.board-reference-move {
  transition: transform 400ms ease;
}

[data-board-part='dialog'] {
  background: Canvas;
  border: 1px solid CanvasText;
  color: CanvasText;
  display: grid;
  gap: 0.5rem;
  left: 50%;
  padding: 1rem;
  position: fixed;
  top: 20%;
  transform: translateX(-50%);
  z-index: 50;
}

[data-board-list] {
  background: Canvas;
  border: 1px solid CanvasText;
  max-block-size: 16rem;
  overflow: auto;
  z-index: 60;
}
</style>
