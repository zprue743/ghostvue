<script setup lang="ts">
import '@ghostvue/themes/recipes/board.css'
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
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
  type BoardColumnId,
  type BoardExposed,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type BoardPlacement,
} from '@ghostvue/vue'

/*
 * The board has no card limit, no shortcut and no selection of its own. This
 * page adds all three around it. Every way to move a card (Move to…, a drag,
 * the shortcut and the menu for selected cards) asks the same `limitReason`
 * and changes the same records, so none of them can overfill a column.
 */

const columns: readonly BoardColumn[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

/** The most cards each column takes. A column without an entry has no limit. */
const limits: Readonly<Partial<Record<BoardColumnId, number>>> = { doing: 2 }

const issues = shallowRef<readonly BoardCard[]>([
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
])

const selected = shallowRef<ReadonlySet<BoardCardId>>(new Set())
/** Why the last shortcut or menu move was refused. Move to… and a drag show their own reason. */
const refusal = shallowRef('')

const board = useTemplateRef<BoardExposed>('board')
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const selectedCards = computed(() =>
  issues.value.filter((issue) => selected.value.has(issue.id)),
)

function cardsIn(columnId: BoardColumnId): readonly BoardCard[] {
  return issues.value.filter((issue) => issue.columnId === columnId)
}

function columnTitle(columnId: BoardColumnId): string {
  return columns.find((column) => column.id === columnId)?.title ?? columnId
}

function cardsText(count: number): string {
  return `${String(count)} ${count === 1 ? 'card' : 'cards'}`
}

function isFull(columnId: BoardColumnId): boolean {
  const limit = limits[columnId]
  return limit !== undefined && cardsIn(columnId).length >= limit
}

/** Why these cards can't all go to the column, or `undefined` when they fit. */
function limitReason(
  moving: readonly BoardCard[],
  toColumnId: BoardColumnId,
): string | undefined {
  const limit = limits[toColumnId]
  const arriving = moving.filter((card) => card.columnId !== toColumnId).length
  // A reorder adds nothing, so it stays possible in a full column.
  if (limit === undefined || arriving === 0) return undefined
  const room = limit - cardsIn(toColumnId).length
  if (arriving <= room) return undefined
  const title = columnTitle(toColumnId)
  return room > 0
    ? `${title} has room for only ${String(room)} more. Select fewer cards.`
    : `${title} is full, with ${cardsText(limit)}. Move one out first.`
}

/** The app's ordering rule: before the named card, or after the column's last card. */
function place(
  ids: ReadonlySet<BoardCardId>,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): void {
  const rest = issues.value.filter((issue) => !ids.has(issue.id))
  const moving = issues.value
    .filter((issue) => ids.has(issue.id))
    .map((issue) => ({ ...issue, columnId: toColumnId }))
  const anchor =
    placement.kind === 'before'
      ? rest.findIndex((issue) => issue.id === placement.cardId)
      : -1
  const at =
    anchor >= 0
      ? anchor
      : rest.map((issue) => issue.columnId).lastIndexOf(toColumnId) + 1
  issues.value = [...rest.slice(0, at), ...moving, ...rest.slice(at)]
}

/* Move to… and dragging. The warning comes before the choice is confirmed. */
function describeMove(
  request: BoardMoveRequest,
  card: BoardCard,
): BoardMoveNotice | undefined {
  const message = limitReason([card], request.toColumnId)
  return message === undefined ? undefined : { tone: 'warning', message }
}

function requestMove(request: BoardMoveRequest): BoardMoveOutcome {
  refusal.value = ''
  const card = issues.value.find((issue) => issue.id === request.cardId)
  // Checked again here: the column can fill up while the dialog is open.
  const reason = card && limitReason([card], request.toColumnId)
  if (reason !== undefined) return { status: 'rejected', message: reason }
  place(new Set([request.cardId]), request.toColumnId, request.placement)
  return { status: 'accepted' }
}

/** Shows and announces why the page itself refused a move. */
function refuse(reason: string): void {
  refusal.value = reason
  board.value?.announce(reason)
}

/*
 * Alt+Shift with an arrow key moves the card that has focus. The listener is on
 * the wrapper, and `data-card-id` says which card the key was pressed in. The
 * board keeps focus on the card by ID, so the next press moves it further.
 */
function onKeydown(event: KeyboardEvent): void {
  if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey) return
  if (!event.key.startsWith('Arrow')) return
  const target = event.target
  if (!(target instanceof HTMLElement)) return
  const element = target.closest<HTMLElement>('[data-card-id]')
  const card = issues.value.find(
    (issue) => issue.id === element?.dataset['cardId'],
  )
  if (!element || !card) return
  event.preventDefault()

  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    moveWithinColumn(card, event.key === 'ArrowUp' ? -1 : 1)
    return
  }
  const isRtl = getComputedStyle(element).direction === 'rtl'
  moveToNextColumn(card, (event.key === 'ArrowRight') === isRtl ? -1 : 1)
}

function moveWithinColumn(card: BoardCard, step: -1 | 1): void {
  const siblings = cardsIn(card.columnId)
  const from = siblings.indexOf(card)
  if (!siblings[from + step]) return
  // Down means before the card after the next one, or at the end.
  const anchor = siblings[step === -1 ? from - 1 : from + 2]
  moveOne(
    card,
    card.columnId,
    anchor ? { kind: 'before', cardId: anchor.id } : { kind: 'end' },
  )
}

function moveToNextColumn(card: BoardCard, step: -1 | 1): void {
  const from = columns.findIndex((column) => column.id === card.columnId)
  const to = columns[from + step]
  if (to) moveOne(card, to.id, { kind: 'end' })
}

function moveOne(
  card: BoardCard,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): void {
  const reason = limitReason([card], toColumnId)
  if (reason !== undefined) {
    refuse(reason)
    return
  }
  refusal.value = ''
  place(new Set([card.id]), toColumnId, placement)
  const siblings = cardsIn(toColumnId)
  const position = siblings.findIndex((issue) => issue.id === card.id) + 1
  // The board announces the moves it requested. This one is the page's.
  board.value?.announce(
    `${card.title} moved to ${columnTitle(toColumnId)}, ${String(position)} of ${String(siblings.length)}.`,
  )
}

function toggleSelected(id: BoardCardId, isSelected: boolean): void {
  const next = new Set(selected.value)
  if (isSelected) next.add(id)
  else next.delete(id)
  selected.value = next
}

/*
 * All selected cards move in one change of the records, or none does. They stay
 * selected, so the menu button keeps focus and a second move needs no new
 * selection.
 */
function moveSelected(toColumnId: BoardColumnId): void {
  const moving = selectedCards.value
  const reason = limitReason(moving, toColumnId)
  if (reason !== undefined) {
    refuse(reason)
    return
  }
  refusal.value = ''
  place(selected.value, toColumnId, { kind: 'end' })
  board.value?.announce(
    `${cardsText(moving.length)} moved to ${columnTitle(toColumnId)}.`,
  )
}
</script>

<template>
  <div class="limits ghost-themed-scope">
    <div class="limits__toolbar">
      <p class="limits__hint">
        In a card, press <kbd>Alt</kbd> + <kbd>Shift</kbd> + an arrow key to
        move it.
      </p>
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger
          :as="GhostButton"
          variant="outline"
          tone="neutral"
          size="sm"
          :disabled="selectedCards.length === 0"
          >Move {{ selectedCards.length }} selected</GhostDropdownMenuTrigger
        >
        <GhostDropdownMenuContent placement="bottom-end" :offset="4">
          <GhostDropdownMenuItem
            v-for="column in columns"
            :key="column.id"
            @select="moveSelected(column.id)"
            >{{ column.title }}</GhostDropdownMenuItem
          >
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>
    </div>
    <p v-if="refusal" class="limits__refusal">{{ refusal }}</p>
    <!-- The keys only add to what each card's own controls already do. -->
    <div class="limits__board" @keydown="onKeydown">
      <GhostBoard
        ref="board"
        aria-label="Team board"
        :heading-level="2"
        :columns="columns"
        :cards="issues"
        :request-move="requestMove"
        :describe-move="describeMove"
        :portal-to="portalHost ?? 'body'"
      >
        <template #columnHeading="{ column, count }">
          <span class="limits__heading">
            {{ column.title }}
            <span class="limits__count">{{
              limits[column.id] === undefined
                ? cardsText(count)
                : `${String(count)} of ${cardsText(limits[column.id] ?? 0)}`
            }}</span>
            <GhostBadge v-if="isFull(column.id)" tone="warning"
              >Full</GhostBadge
            >
          </span>
        </template>
        <template #card="{ card }">
          <label class="limits__card">
            <GhostCheckbox
              :model-value="selected.has(card.id)"
              :aria-label="`Select ${card.title}`"
              @update:model-value="toggleSelected(card.id, $event === true)"
            />
            {{ card.title }}
          </label>
        </template>
      </GhostBoard>
    </div>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<!--
  Scoped is enough here: every styled element is written in this file. The
  columns, card frame and dialog come from the board recipe.
-->
<style scoped>
.limits {
  display: grid;
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.limits__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.limits__hint,
.limits__refusal {
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.limits__hint {
  color: var(--ghost-text-muted);
}

.limits__refusal {
  color: var(--ghost-status-warning-fg);
}

.limits__heading {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.limits__count {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-weight: normal;
}

.limits__card {
  align-items: center;
  color: var(--ghost-text-default);
  display: flex;
  gap: var(--ghost-space-gap-sm);
}
</style>
