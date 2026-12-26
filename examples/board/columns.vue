<script setup lang="ts">
import '@ghostvue/themes/recipes/board.css'
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardColumnId,
  type BoardExposed,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * Collapsed columns and column order, on the themed board. Both are this
 * page's records: `collapsedColumns` is bound with v-model, and the order is
 * the array the page passes as `columns`. The board gives every column a
 * toggle and keeps focus where it was, also on a button whose column moves.
 */

const allColumns: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]
const defaultOrder = allColumns.map(({ id }) => id)

const issues = shallowRef<readonly BoardCard[]>([
  { id: 'crash', columnId: 'triage', title: 'Crash on save' },
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
  { id: 'export', columnId: 'done', title: 'Add CSV export' },
])

// Save these two to bring back someone's view of the board.
const order = shallowRef<readonly BoardColumnId[]>(defaultOrder)
const collapsed = shallowRef<readonly BoardColumnId[]>(['triage', 'done'])

const columns = computed(() =>
  order.value.flatMap((id) => allColumns.filter((column) => column.id === id)),
)

const board = useTemplateRef<BoardExposed>('board')
const portalHost = useTemplateRef<HTMLElement>('portalHost')

function moveColumn(column: BoardColumn, step: -1 | 1): void {
  const from = order.value.indexOf(column.id)
  const to = from + step
  // The buttons of the first and last column are only `aria-disabled`, so the
  // pressed one keeps focus when its column reaches the edge.
  if (to < 0 || to >= order.value.length) return
  const next = order.value.filter((id) => id !== column.id)
  next.splice(to, 0, column.id)
  order.value = next
  board.value?.announce(
    `${column.title} is now column ${String(to + 1)} of ${String(order.value.length)}.`,
  )
}

function resetView(): void {
  order.value = defaultOrder
  collapsed.value = []
  board.value?.announce('All columns shown in their first order.')
}

/* The board expands nothing by itself, so a link to a card does it first. */
async function showCard(id: string): Promise<void> {
  const card = issues.value.find((issue) => issue.id === id)
  collapsed.value = collapsed.value.filter(
    (columnId) => columnId !== card?.columnId,
  )
  await nextTick()
  board.value?.focusCard(id)
}

function requestMove(request: BoardMoveRequest): BoardMoveOutcome {
  const moving = issues.value.find((issue) => issue.id === request.cardId)
  if (!moving) return { status: 'rejected', message: 'This card is gone.' }
  if (moving.id === 'crash' && request.toColumnId === 'done') {
    return {
      status: 'rejected',
      message: 'Crash on save needs a fix version before it can be done.',
    }
  }
  const rest = issues.value.filter((issue) => issue !== moving)
  const { placement } = request
  const at =
    placement.kind === 'before'
      ? rest.findIndex((issue) => issue.id === placement.cardId)
      : rest.length
  issues.value = [
    ...rest.slice(0, at),
    { ...moving, columnId: request.toColumnId },
    ...rest.slice(at),
  ]
  return { status: 'accepted' }
}
</script>

<template>
  <div class="columns ghost-themed-scope">
    <div class="columns__toolbar">
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        @click="showCard('export')"
        >Go to Add CSV export</GhostButton
      >
      <GhostButton variant="outline" tone="neutral" size="sm" @click="resetView"
        >Reset columns</GhostButton
      >
    </div>
    <GhostBoard
      ref="board"
      v-model:collapsed-columns="collapsed"
      aria-label="Team board"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :request-move="requestMove"
      :portal-to="portalHost ?? 'body'"
    >
      <template #columnFooter="{ column }">
        <div class="columns__order">
          <GhostButton
            variant="ghost"
            tone="neutral"
            size="sm"
            :aria-label="`Move ${column.title} earlier`"
            :aria-disabled="column.id === order[0] ? 'true' : undefined"
            @click="moveColumn(column, -1)"
          >
            <span class="columns__arrow" aria-hidden="true">←</span>
          </GhostButton>
          <GhostButton
            variant="ghost"
            tone="neutral"
            size="sm"
            :aria-label="`Move ${column.title} later`"
            :aria-disabled="column.id === order.at(-1) ? 'true' : undefined"
            @click="moveColumn(column, 1)"
          >
            <span class="columns__arrow" aria-hidden="true">→</span>
          </GhostButton>
        </div>
      </template>
    </GhostBoard>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style scoped>
.columns {
  display: grid;
  gap: var(--ghost-space-gap-md);
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  min-inline-size: 0;
}

.columns__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.columns__order {
  display: flex;
  justify-content: space-between;
}

.columns__order [aria-disabled='true'] {
  cursor: default;
  opacity: 0.45;
}

[dir='rtl'] .columns__arrow {
  display: inline-block;
  scale: -1 1;
}
</style>
