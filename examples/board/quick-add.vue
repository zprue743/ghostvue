<script setup lang="ts">
import { reactive, shallowRef, useId, useTemplateRef } from 'vue'

import {
  GhostBoard,
  GhostVisuallyHidden,
  type BoardCard,
  type BoardColumn,
  type BoardColumnId,
  type BoardExposed,
  type BoardMoveOutcome,
  type BoardMoveRequest,
  type BoardPlacement,
} from '@ghostvue/vue'

/*
 * Quick add in the `columnFooter` slot and a move shortcut, on the headless
 * board. The board creates no cards and takes no keys: this page owns the
 * records, gives each new card a stable ID, and applies one rule, In progress
 * takes two cards, to adding, to the shortcut and to Move to…. A refused
 * change leaves the records as they were and focus where it was.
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
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
])

/** Typed titles and the last refusal, per column footer. */
const drafts = reactive<Record<BoardColumnId, string>>({})
const errors = reactive<Record<BoardColumnId, string>>({})

let lastId = 0
// Prefix for the error IDs, unique even with two boards on one page.
const errorIdPrefix = useId()
const board = useTemplateRef<BoardExposed>('board')

function cardsIn(columnId: BoardColumnId): readonly BoardCard[] {
  return issues.value.filter((issue) => issue.columnId === columnId)
}

function columnTitle(columnId: BoardColumnId): string {
  return columns.find((column) => column.id === columnId)?.title ?? columnId
}

/** Why one more card can't enter the column, or `undefined` when it fits. */
function fullReason(card: BoardCard | undefined, toColumnId: BoardColumnId) {
  const limit = limits[toColumnId]
  // A reorder adds nothing, so it stays possible in a full column.
  if (limit === undefined || card?.columnId === toColumnId) return undefined
  if (cardsIn(toColumnId).length < limit) return undefined
  return `${columnTitle(toColumnId)} is full, with ${String(limit)} cards. Move one out first.`
}

function positionText(card: BoardCard): string {
  const siblings = cardsIn(card.columnId)
  const index = siblings.findIndex((issue) => issue.id === card.id)
  return `${String(index + 1)} of ${String(siblings.length)}`
}

/*
 * The form keeps focus in its field, so the next card can be typed at once.
 * The new card is appended to a new array; existing records are reused as
 * they are, so every other card keeps its ID and element.
 */
function quickAdd(column: BoardColumn): void {
  const title = (drafts[column.id] ?? '').trim()
  const reason =
    title === '' ? 'Type a title first.' : fullReason(undefined, column.id)
  if (reason !== undefined) {
    errors[column.id] = reason
    board.value?.announce(reason)
    return
  }
  lastId += 1
  const card: BoardCard = {
    id: `new-${String(lastId)}`,
    columnId: column.id,
    title,
  }
  issues.value = [...issues.value, card]
  drafts[column.id] = ''
  errors[column.id] = ''
  board.value?.announce(
    `${title} added to ${column.title}, ${positionText(card)}.`,
  )
}

/** The app's ordering rule: before the named card, or after the column's last card. */
function place(
  card: BoardCard,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): BoardCard {
  const rest = issues.value.filter((issue) => issue.id !== card.id)
  const moved = { ...card, columnId: toColumnId }
  const anchor =
    placement.kind === 'before'
      ? rest.findIndex((issue) => issue.id === placement.cardId)
      : -1
  const at =
    anchor >= 0
      ? anchor
      : rest.map((issue) => issue.columnId).lastIndexOf(toColumnId) + 1
  issues.value = [...rest.slice(0, at), moved, ...rest.slice(at)]
  return moved
}

/* Move to… and dragging. Checked when asked: the column can fill meanwhile. */
function requestMove(request: BoardMoveRequest): BoardMoveOutcome {
  const card = issues.value.find((issue) => issue.id === request.cardId)
  if (!card) return { status: 'rejected', message: 'This card is gone.' }
  const reason = fullReason(card, request.toColumnId)
  if (reason !== undefined) return { status: 'rejected', message: reason }
  place(card, request.toColumnId, request.placement)
  return { status: 'accepted' }
}

/*
 * Alt+Shift with an arrow key moves the card that has focus. The listener is
 * on the wrapper, and `data-card-id` says which card the key was pressed in.
 * The board keeps focus on the card by ID, so the next press moves it further.
 * A refused move changes nothing and leaves focus where it is.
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
    const siblings = cardsIn(card.columnId)
    const from = siblings.indexOf(card)
    const step = event.key === 'ArrowUp' ? -1 : 1
    if (!siblings[from + step]) return
    // Down means before the card after the next one, or at the end.
    const anchor = siblings[step === -1 ? from - 1 : from + 2]
    moveOne(
      card,
      card.columnId,
      anchor ? { kind: 'before', cardId: anchor.id } : { kind: 'end' },
    )
    return
  }
  const isRtl = getComputedStyle(element).direction === 'rtl'
  const step = (event.key === 'ArrowRight') === isRtl ? -1 : 1
  const to = columns[columns.findIndex((c) => c.id === card.columnId) + step]
  if (to) moveOne(card, to.id, { kind: 'end' })
}

function moveOne(
  card: BoardCard,
  toColumnId: BoardColumnId,
  placement: BoardPlacement,
): void {
  const reason = fullReason(card, toColumnId)
  if (reason !== undefined) {
    board.value?.announce(reason)
    return
  }
  const moved = place(card, toColumnId, placement)
  // The board announces the moves it requested. This one is the page's.
  board.value?.announce(
    `${card.title} moved to ${columnTitle(toColumnId)}, ${positionText(moved)}.`,
  )
}
</script>

<template>
  <div class="quick-add">
    <p class="quick-add__hint">
      Add a card at the end of a column. In a card, press <kbd>Alt</kbd> +
      <kbd>Shift</kbd> + an arrow key to move it.
    </p>
    <!-- The keys only add to what each card's own Move to… already does. -->
    <div @keydown="onKeydown">
      <GhostBoard
        ref="board"
        class="quick-add__board"
        aria-label="Team board"
        :heading-level="2"
        :columns="columns"
        :cards="issues"
        :request-move="requestMove"
      >
        <template #columnFooter="{ column }">
          <form
            class="quick-add__form"
            novalidate
            @submit.prevent="quickAdd(column)"
          >
            <input
              v-model="drafts[column.id]"
              class="quick-add__field"
              :aria-label="`New card in ${column.title}`"
              :aria-invalid="errors[column.id] ? 'true' : undefined"
              :aria-describedby="
                errors[column.id] ? `${errorIdPrefix}-${column.id}` : undefined
              "
              autocomplete="off"
              placeholder="New card"
              @input="errors[column.id] = ''"
            />
            <button type="submit" class="quick-add__button">
              Add<GhostVisuallyHidden>{{
                ` to ${column.title}`
              }}</GhostVisuallyHidden>
            </button>
            <p
              v-if="errors[column.id]"
              :id="`${errorIdPrefix}-${column.id}`"
              class="quick-add__error"
            >
              {{ errors[column.id] }}
            </p>
          </form>
        </template>
      </GhostBoard>
    </div>
  </div>
</template>

<!--
  Unscoped: the dialog and the select lists are teleported to the body, out
  of reach of scoped styles. Semantic tokens with system-color fallbacks keep
  the copied source usable without a theme.
-->
<style>
.quick-add {
  display: grid;
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md, 0.75rem);
  min-inline-size: 0;
}

.quick-add__hint,
.quick-add__error {
  font-size: 0.875rem;
  margin: 0;
}

.quick-add__hint {
  color: var(--ghost-text-muted, GrayText);
}

.quick-add__error {
  color: var(--ghost-text-danger, CanvasText);
  flex-basis: 100%;
}

.quick-add__board [data-part='region'] {
  /* Contains the visually hidden text, so it scrolls with the columns. */
  position: relative;
  display: grid;
  gap: var(--ghost-space-gap-md, 0.75rem);
  grid-auto-columns: minmax(12rem, 1fr);
  grid-auto-flow: column;
  overflow: auto;
  padding: var(--ghost-space-inset-2xs, 2px);
}

.quick-add__board [data-part='column'] {
  align-content: start;
  background: var(--ghost-elevation-1-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-md, 6px);
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  /* Cards stay as wide as the column, however wide the field would like to be. */
  grid-template-columns: minmax(0, 1fr);
  padding: var(--ghost-space-inset-sm, 0.5rem);
}

.quick-add__board [data-part='column-heading'] {
  font-size: 1rem;
  margin: 0;
}

.quick-add__board [data-part='column-count'],
.quick-add__board [data-part='column-empty'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  font-weight: normal;
}

.quick-add__board [data-part='cards'] {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

.quick-add__board [data-part='card'] {
  background: var(--ghost-elevation-2-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-sm, 4px);
  display: grid;
  gap: var(--ghost-space-gap-xs, 0.25rem);
  justify-items: start;
  padding: var(--ghost-space-inset-sm, 0.5rem);
  position: relative;
}

.quick-add__board [data-part='card'][data-dragging] {
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  z-index: 2;
}

.quick-add__board [data-move-error] [data-part='move-status'] {
  color: var(--ghost-text-danger, CanvasText);
}

.quick-add__form {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs, 0.25rem);
}

.quick-add__field {
  flex: 1 1 6rem;
  min-inline-size: 0;
}

.quick-add__field,
.quick-add__button,
.quick-add__board [data-part='move-button'],
[data-board-part='move-confirm'],
[data-board-part='move-cancel'],
[data-board-part='dialog'] [data-part='trigger'] {
  background: var(--ghost-elevation-1-bg, Canvas);
  border: 1px solid var(--ghost-border-default, CanvasText);
  border-radius: var(--ghost-radius-sm, 4px);
  color: inherit;
  font: inherit;
  min-block-size: 2rem;
  padding-inline: var(--ghost-space-inset-sm, 0.5rem);
}

.quick-add__field[aria-invalid='true'] {
  border-color: var(--ghost-border-danger, CanvasText);
}

[data-board-part='dialog'] {
  background: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-border-default, CanvasText);
  border-radius: var(--ghost-radius-md, 6px);
  color: var(--ghost-surface-fg, CanvasText);
  display: grid;
  gap: var(--ghost-space-gap-md, 0.75rem);
  inset-block-start: 50%;
  inset-inline-start: 50%;
  inline-size: min(28rem, calc(100vw - 2rem));
  max-block-size: calc(100dvh - 4rem);
  overflow: auto;
  padding: var(--ghost-space-inset-lg, 1rem);
  position: fixed;
  transform: translate(-50%, -50%);
  z-index: 50;
}

[data-board-part='dialog'] form {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

[data-board-part='dialog'] [data-part='trigger'] {
  inline-size: 100%;
  text-align: start;
}

[data-board-part='move-error'] {
  color: var(--ghost-text-danger, CanvasText);
}

[data-board-list] {
  background: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-border-default, CanvasText);
  border-radius: var(--ghost-radius-sm, 4px);
  max-block-size: 16rem;
  overflow: auto;
  padding: var(--ghost-space-inset-2xs, 2px);
  z-index: 60;
}

[data-board-list] [role='option'] {
  padding: var(--ghost-space-inset-xs, 0.25rem)
    var(--ghost-space-inset-sm, 0.5rem);
}

[data-board-list] [role='option'][data-highlighted],
[data-board-list] [role='option']:focus {
  background: var(--ghost-action-neutral-bg, Highlight);
  outline: none;
}

@media (forced-colors: active) {
  [data-board-list] [role='option'][data-highlighted],
  [data-board-list] [role='option']:focus {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
