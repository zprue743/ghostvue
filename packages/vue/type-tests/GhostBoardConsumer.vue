<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import {
  GhostBoard,
  type BoardCard,
  type BoardCardSlotProps,
  type BoardColumn,
  type BoardColumnId,
  type BoardExposed,
  type BoardMoveInitial,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type BoardPlacement,
  type BoardPlacementContext,
} from '../src'

import { markUsed } from './mark-used'

/* TCard flows from `cards` to the slot, suggestPlacement and describeMove. */
interface Issue extends BoardCard {
  readonly estimate: number
}

const columns: BoardColumn[] = [{ id: 'todo', title: 'To do' }]
const cards = shallowRef<Issue[]>([
  { id: 'login', columnId: 'todo', title: 'Fix login', estimate: 3 },
])
const board = ref<BoardExposed | null>(null)
const collapsed = shallowRef<readonly BoardColumnId[]>([])

/* BoardPlacement narrows by kind. */
function describePlacement(placement: BoardPlacement): string {
  switch (placement.kind) {
    case 'before':
      return placement.cardId
    case 'end':
      return 'end'
  }
}

/* BoardMoveOutcome narrows by status. */
function reason(outcome: BoardMoveOutcome): string | undefined {
  return outcome.status === 'rejected' ? outcome.message : undefined
}

// @ts-expect-error A rejection needs its message.
const missingMessage: BoardMoveOutcome = { status: 'rejected' }

// @ts-expect-error `before` needs the anchor card ID.
const missingAnchor: BoardPlacement = { kind: 'before' }

/* requestMove may answer synchronously or with a promise. */
const syncMove = (): BoardMoveOutcome => ({ status: 'accepted' })
const asyncMove = async (
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> => {
  await Promise.resolve(request.cardId)
  return { status: 'rejected', message: 'No.' }
}

function suggest(
  context: BoardPlacementContext<Issue>,
): BoardPlacement | undefined {
  const estimate: number = context.card.estimate
  markUsed(estimate, context.toColumn.title)
  return undefined
}

function notice(
  request: BoardMoveRequest,
  card: Issue,
): BoardMoveNotice | undefined {
  return card.estimate > 2
    ? { tone: 'warning', message: `${request.cardId} is large.` }
    : undefined
}

function onCard(props: BoardCardSlotProps<Issue>): number {
  return props.card.estimate + props.position.index
}

const initial: BoardMoveInitial = { toColumnId: 'todo' }

markUsed(
  describePlacement,
  reason,
  missingMessage,
  missingAnchor,
  onCard,
  () => {
    board.value?.openMove('login', initial)
    board.value?.openMove('login')
    board.value?.focusCard('login')
    board.value?.announce('Saved.')
  },
)
</script>

<template>
  <GhostBoard
    ref="board"
    aria-label="Triage board"
    :columns="columns"
    :cards="cards"
    :request-move="syncMove"
    :suggest-placement="suggest"
    :describe-move="notice"
  >
    <template #card="{ card, pending, moveError }"
      >{{ card.estimate }} {{ pending }} {{ moveError }}</template
    >
    <template #columnHeading="{ column, count }"
      >{{ column.title }} {{ count }}</template
    >
  </GhostBoard>

  <GhostBoard
    aria-label="Triage board"
    :columns="columns"
    :cards="cards"
    :request-move="asyncMove"
  />

  <GhostBoard
    v-model:collapsed-columns="collapsed"
    aria-label="Triage board"
    :columns="columns"
    :cards="cards"
    :messages="{
      columnToggle: 'Issues',
      columnToggleContext: (column) => `of ${column.title}`,
    }"
  />

  <GhostBoard
    aria-label="Triage board"
    :columns="columns"
    :cards="cards"
    :default-collapsed-columns="['todo']"
  />

  <!-- @vue-expect-error Column IDs are strings. -->
  <GhostBoard
    aria-label="Triage board"
    :columns="columns"
    :cards="cards"
    :collapsed-columns="[1]"
  />

  <!-- @vue-expect-error cards is required. -->
  <GhostBoard aria-label="Triage board" :columns="columns" />

  <!-- @vue-expect-error columns is required. -->
  <GhostBoard aria-label="Triage board" :cards="cards" />
</template>
