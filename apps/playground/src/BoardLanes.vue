<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardLane,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * Browser fixture for board lanes (tests/e2e/board-lanes.spec.ts), themed by
 * the opt-in board recipe with no CSS of its own for the board. Team A has
 * more cards than Team B, and Platform has none. A request stays outstanding
 * until the test settles it through `window.boardLanes`, which also changes
 * the records as a teammate would.
 *
 * `?collapsed=done` starts with that column collapsed and gives every column
 * its toggle. `?optimistic` moves the card before the outcome.
 */
interface Issue extends BoardCard {
  readonly team: string
}

const params = new URLSearchParams(window.location.search)
const collapsedColumns = params.get('collapsed')?.split(',')
const optimistic = params.has('optimistic')

const columns = shallowRef<readonly BoardColumn[]>([
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
])

const lanes = shallowRef<readonly BoardLane[]>([
  { id: 'a', title: 'Team A' },
  { id: 'b', title: 'Team B' },
  { id: 'platform', title: 'Platform' },
])

const issues = shallowRef<readonly Issue[]>([
  { id: 'login', columnId: 'todo', team: 'a', title: 'Fix login' },
  { id: 'auth', columnId: 'todo', team: 'b', title: 'Refactor auth' },
  { id: 'docs', columnId: 'todo', team: 'a', title: 'Update docs' },
  { id: 'vue', columnId: 'doing', team: 'a', title: 'Upgrade Vue' },
  { id: 'csv', columnId: 'done', team: 'b', title: 'Add CSV export' },
])

const portalHost = useTemplateRef<HTMLElement>('portalHost')
const requests: BoardMoveRequest[] = []
const outstanding = new Map<string, (accept: boolean) => void>()

function applyMove(request: BoardMoveRequest): void {
  const moving = issues.value.find((issue) => issue.id === request.cardId)
  if (!moving) return
  const rest = issues.value.filter((issue) => issue !== moving)
  const { placement, toColumnId: columnId, toLaneId: team = '' } = request
  const last = rest
    .filter((issue) => issue.columnId === columnId && issue.team === team)
    .at(-1)
  const at =
    placement.kind === 'before'
      ? rest.findIndex((issue) => issue.id === placement.cardId)
      : last
        ? rest.indexOf(last) + 1
        : rest.length
  issues.value = [
    ...rest.slice(0, at),
    { ...moving, columnId, team },
    ...rest.slice(at),
  ]
}

function requestMove(request: BoardMoveRequest): Promise<BoardMoveOutcome> {
  requests.push(request)
  const before = issues.value
  if (optimistic) applyMove(request)
  return new Promise((resolve) => {
    outstanding.set(request.cardId, (accept) => {
      if (accept && !optimistic) applyMove(request)
      if (!accept && optimistic) issues.value = before
      resolve(
        accept
          ? { status: 'accepted' }
          : {
              status: 'rejected',
              message: 'Team B has no room this week.',
            },
      )
    })
  })
}

/* Test hooks. */
Reflect.set(window, 'boardLanes', {
  requests: () => requests,
  settle: (cardId: string, accept: boolean) => {
    outstanding.get(cardId)?.(accept)
    outstanding.delete(cardId)
  },
  setTeam: (id: string, team: string) => {
    issues.value = issues.value.map((issue) =>
      issue.id === id ? { ...issue, team } : issue,
    )
  },
  removeCard: (id: string) => {
    issues.value = issues.value.filter((issue) => issue.id !== id)
  },
  removeColumn: (id: string) => {
    columns.value = columns.value.filter((column) => column.id !== id)
  },
  removeLane: (id: string) => {
    lanes.value = lanes.value.filter((lane) => lane.id !== id)
  },
  renameLane: (id: string, title: string) => {
    lanes.value = lanes.value.map((lane) =>
      lane.id === id ? { id, title } : lane,
    )
  },
  reverseLanes: () => {
    lanes.value = [...lanes.value].reverse()
  },
})
</script>

<template>
  <div class="board-lanes-page">
    <h1 id="board-heading">Work by team</h1>
    <GhostBoard
      aria-labelledby="board-heading"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :lanes="lanes"
      :card-lane="(issue) => issue.team"
      :default-collapsed-columns="collapsedColumns"
      :request-move="requestMove"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" />
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches the board. */
.board-lanes-page {
  padding: 1rem;
}

h1 {
  font-size: 1.25rem;
  margin: 0 0 0.75rem;
}
</style>
