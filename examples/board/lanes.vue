<script setup lang="ts">
import '@ghostvue/themes/recipes/board.css'
import { shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardExposed,
  type BoardLane,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * One board for two teams. The teams are this page's records: `cardLane` reads
 * the lane of a card from it, and a move saves both the column and the lane.
 */

interface Issue extends BoardCard {
  readonly teamId: string
}

const columns: readonly BoardColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const teams = shallowRef<readonly BoardLane[]>([
  { id: 'a', title: 'Team A' },
  { id: 'b', title: 'Team B' },
])

const issues = shallowRef<readonly Issue[]>([
  { id: 'login', columnId: 'todo', teamId: 'a', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', teamId: 'a', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', teamId: 'b', title: 'Refactor auth' },
  { id: 'vue', columnId: 'doing', teamId: 'a', title: 'Upgrade Vue' },
  { id: 'export', columnId: 'done', teamId: 'b', title: 'Add CSV export' },
])

const board = useTemplateRef<BoardExposed>('board')
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const cardLane = (issue: Issue) => issue.teamId

/* Team B takes three cards. The dialog, a drag and a move ask the same rule. */
function limitReason(request: BoardMoveRequest): string | undefined {
  if (request.toLaneId !== 'b' || request.fromLaneId === 'b') return undefined
  return issues.value.filter((issue) => issue.teamId === 'b').length >= 3
    ? 'Team B has no room this week.'
    : undefined
}

function describeMove(request: BoardMoveRequest): BoardMoveNotice | undefined {
  const message = limitReason(request)
  return message === undefined ? undefined : { tone: 'warning', message }
}

function requestMove(request: BoardMoveRequest): BoardMoveOutcome {
  const message = limitReason(request)
  if (message !== undefined) return { status: 'rejected', message }
  const moving = issues.value.find((issue) => issue.id === request.cardId)
  if (!moving) return { status: 'rejected', message: 'This card is gone.' }
  const { placement, toColumnId: columnId, toLaneId: teamId = '' } = request
  const rest = issues.value.filter((issue) => issue !== moving)
  // The end is after the last card of this column in this lane.
  const last = rest
    .filter((issue) => issue.columnId === columnId && issue.teamId === teamId)
    .at(-1)
  const at =
    placement.kind === 'before'
      ? rest.findIndex((issue) => issue.id === placement.cardId)
      : last
        ? rest.indexOf(last) + 1
        : rest.length
  issues.value = [
    ...rest.slice(0, at),
    { ...moving, columnId, teamId },
    ...rest.slice(at),
  ]
  return { status: 'accepted' }
}

/* Lanes render in the order of the array. */
function swapTeams(): void {
  teams.value = [...teams.value].reverse()
  board.value?.announce(`${teams.value[0]?.title ?? ''} is now first.`)
}
</script>

<template>
  <div class="lanes ghost-themed-scope">
    <GhostButton
      class="lanes__swap"
      variant="outline"
      tone="neutral"
      size="sm"
      @click="swapTeams"
      >Swap the teams</GhostButton
    >
    <GhostBoard
      ref="board"
      aria-label="Work by team"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :lanes="teams"
      :card-lane="cardLane"
      :request-move="requestMove"
      :describe-move="describeMove"
      :portal-to="portalHost ?? 'body'"
    />
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style scoped>
.lanes {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
}

.lanes__swap {
  justify-self: start;
}
</style>
