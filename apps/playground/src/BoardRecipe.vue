<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * Browser fixture for the opt-in board recipe (tests/e2e/board-recipe.spec.ts):
 * the triage board of docs/components/board-spec.md#board-fixture with no
 * consumer CSS, so every visual comes from the recipe. Done starts empty,
 * Upgrade Vue cannot move, and moves stay outstanding until the test settles
 * them through `window.boardRecipe.settle(cardId, outcome)`, so a pending
 * card, a failed move and a rejection inside the open dialog are all
 * reachable without timers. Moves to Done carry an info notice and moves to
 * In progress a warning. `pointerDrag` keeps its default (on), so the drag
 * tests drag cards with the real mouse and the recipe alone styles the drag.
 *
 * The dialog and its lists portal to a host inside the page, as the triage
 * example does; `.ghost-theme` on <body> puts that host in the theme scope.
 *
 * `?collapsed=todo,done` starts with those columns collapsed and gives every
 * column its toggle; without the parameter the board has no toggles. `?footer`
 * adds a field and a button that are wider than a column together.
 *
 * The `triage-board` class only gives the cascade test a single-class
 * consumer selector to aim at.
 */

const columns: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const issues = shallowRef<readonly BoardCard[]>([
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue', movable: false },
])

const params = new URLSearchParams(window.location.search)
const collapsedColumns = params.get('collapsed')?.split(',')
const hasFooter = params.has('footer')

const portalHost = useTemplateRef<HTMLElement>('portalHost')

const outstanding = new Map<string, (outcome: BoardMoveOutcome) => void>()

function requestMove(request: BoardMoveRequest): Promise<BoardMoveOutcome> {
  return new Promise((resolve) => {
    outstanding.set(request.cardId, resolve)
  })
}

/* Test hook: answers the outstanding request for one card. */
Reflect.set(window, 'boardRecipe', {
  settle(cardId: string, outcome: BoardMoveOutcome): boolean {
    const resolve = outstanding.get(cardId)
    outstanding.delete(cardId)
    resolve?.(outcome)
    return resolve !== undefined
  },
})

function describeMove(request: BoardMoveRequest): BoardMoveNotice | undefined {
  if (request.toColumnId === 'done') {
    return { tone: 'info', message: 'Done cards are archived after 14 days.' }
  }
  if (request.toColumnId === 'doing') {
    return { tone: 'warning', message: 'In progress already has 1 of 1 cards.' }
  }
  return undefined
}
</script>

<template>
  <div class="board-recipe-page">
    <h1 id="board-heading">Triage board</h1>
    <GhostBoard
      class="triage-board"
      aria-labelledby="board-heading"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :default-collapsed-columns="collapsedColumns"
      :request-move="requestMove"
      :describe-move="describeMove"
      :portal-to="portalHost ?? 'body'"
    >
      <template v-if="hasFooter" #columnFooter="{ column }">
        <form class="board-recipe-footer" @submit.prevent>
          <input :aria-label="`New card in ${column.title}`" />
          <button type="submit">Add to column</button>
        </form>
      </template>
    </GhostBoard>
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches the board. */
.board-recipe-page {
  padding: 1rem;
}

.board-recipe-footer {
  display: flex;
  gap: 0.25rem;
}

.board-recipe-footer input {
  flex: 1 1 6rem;
  min-inline-size: 0;
}

.board-recipe-footer button {
  white-space: nowrap;
}

h1 {
  font-size: 1.25rem;
  margin: 0 0 0.75rem;
}
</style>
