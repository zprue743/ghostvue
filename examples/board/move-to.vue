<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * The board renders the application's records and asks for moves. This
 * page owns the issues, applies an accepted move before answering, and
 * rejects one move it does not allow, so the reason shows in the dialog.
 */

interface Issue extends BoardCard {
  readonly label: string
}

const columns: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const issues = shallowRef<readonly Issue[]>([
  { id: 'crash', columnId: 'triage', title: 'Crash on save', label: 'Bug' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export', label: 'Feature' },
  { id: 'login', columnId: 'todo', title: 'Fix login', label: 'Bug' },
  { id: 'docs', columnId: 'todo', title: 'Update docs', label: 'Docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth', label: 'Chore' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue', label: 'Chore' },
])

/*
 * The app's own ordering: remove the card, then insert it before the named
 * card, or after the last card of the destination column for `end`. A new
 * array keeps the records immutable; the board reads whatever is supplied.
 */
function applyMove(
  list: readonly Issue[],
  request: BoardMoveRequest,
): readonly Issue[] {
  const moving = list.find((issue) => issue.id === request.cardId)
  if (!moving) return list
  const rest = list.filter((issue) => issue.id !== request.cardId)
  const moved: Issue = { ...moving, columnId: request.toColumnId }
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
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

const saveDelay = 400

async function requestMove(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, saveDelay))
  if (request.cardId === 'crash' && request.toColumnId === 'done') {
    return {
      status: 'rejected',
      message: 'Crash on save needs a fix version before it can be done.',
    }
  }
  // Apply the move before answering: acceptance means the records changed.
  issues.value = applyMove(issues.value, request)
  return { status: 'accepted' }
}

/* A change from someone else: the board renders it and keeps focus by ID. */
function teammateFinishesDocs(): void {
  issues.value = applyMove(issues.value, {
    cardId: 'docs',
    fromColumnId: 'todo',
    toColumnId: 'done',
    placement: { kind: 'end' },
  })
}
</script>

<template>
  <div class="board-demo">
    <div class="board-demo__toolbar">
      <button
        type="button"
        class="board-demo__action"
        @click="teammateFinishesDocs"
      >
        Teammate finishes Update docs
      </button>
    </div>
    <GhostBoard
      class="board-demo__board"
      aria-label="Triage board"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :request-move="requestMove"
      pointer-drag
    >
      <template #card="{ card }">
        <span class="board-demo__title">{{ card.title }}</span>
        <span class="board-demo__label">{{ card.label }}</span>
      </template>
    </GhostBoard>
  </div>
</template>

<!--
  Unscoped: the dialog and the select lists are teleported to the body, out
  of reach of scoped styles. Semantic tokens with system-color fallbacks keep
  the copied source usable without a theme.
-->
<style>
.board-demo {
  display: grid;
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md, 0.75rem);
  min-inline-size: 0;
}

.board-demo__toolbar {
  display: flex;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.board-demo__action,
.board-demo [data-part='move-button'],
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

.board-demo__board [data-part='region'] {
  /* Contains the visually hidden text inside cards, so it scrolls with them. */
  position: relative;
  display: grid;
  gap: var(--ghost-space-gap-md, 0.75rem);
  grid-auto-columns: minmax(12rem, 1fr);
  grid-auto-flow: column;
  overflow: auto;
  padding: var(--ghost-space-inset-2xs, 2px);
}

.board-demo__board [data-part='column'] {
  align-content: start;
  background: var(--ghost-elevation-1-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-md, 6px);
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  padding: var(--ghost-space-inset-sm, 0.5rem);
}

.board-demo__board [data-part='column-heading'] {
  font-size: 1rem;
  margin: 0;
}

.board-demo__board [data-part='column-count'],
.board-demo__label,
.board-demo__board [data-part='column-empty'] {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  font-weight: normal;
}

.board-demo__board [data-part='cards'] {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

.board-demo__board [data-part='card'] {
  background: var(--ghost-elevation-2-bg, Canvas);
  border: 1px solid var(--ghost-border-muted, GrayText);
  border-radius: var(--ghost-radius-sm, 4px);
  display: grid;
  gap: var(--ghost-space-gap-xs, 0.25rem);
  justify-items: start;
  padding: var(--ghost-space-inset-sm, 0.5rem);
}

.board-demo__board [data-part='card-content'] {
  display: grid;
}

.board-demo__board [data-part='move-status'] {
  font-size: 0.875rem;
}

.board-demo__board [data-move-error] [data-part='move-status'] {
  color: var(--ghost-text-danger, CanvasText);
}

/*
 * Pointer drag hooks, styled by this example until the board recipe styles
 * them: the dragged card follows the pointer with `translate`, and the drop
 * indicators are pseudo-elements that take no layout space.
 */
.board-demo__board [data-part='column'],
.board-demo__board [data-part='card'] {
  position: relative;
}

.board-demo__board [data-part='card'][data-dragging] {
  box-shadow: var(--ghost-elevation-3-shadow, 0 4px 12px rgb(0 0 0 / 25%));
  cursor: grabbing;
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  z-index: 2;
}

.board-demo__board [data-part='column'][data-drop-target] {
  outline: var(--ghost-focus-ring-width, 2px) dashed
    var(--ghost-border-primary, Highlight);
  outline-offset: calc(-1 * var(--ghost-focus-ring-width, 2px));
}

.board-demo__board [data-part='column'][data-drop-notice='warning'] {
  outline-color: var(--ghost-status-warning-border, Mark);
}

.board-demo__board [data-drop-before]::before,
.board-demo__board [data-part='column'][data-drop-end]::after {
  border-block-start: var(--ghost-focus-ring-width, 2px) solid
    var(--ghost-border-primary, Highlight);
  content: '';
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

.board-demo__board [data-drop-before]::before {
  inset-block-start: calc(-0.5 * var(--ghost-space-gap-sm, 0.5rem) - 1px);
}

.board-demo__board [data-part='column'][data-drop-end]::after {
  inset-block-end: var(--ghost-space-inset-xs, 0.25rem);
  inset-inline: var(--ghost-space-inset-sm, 0.5rem);
}

/* While dragging, the notice tone wins over a late rejection's styling. */
.board-demo__board [data-drop-notice='warning'] [data-part='move-status'] {
  color: var(--ghost-status-warning-fg, CanvasText);
}

.board-demo__board [data-drop-notice='info'] [data-part='move-status'] {
  color: var(--ghost-status-info-fg, CanvasText);
}

@media (forced-colors: active) {
  .board-demo__board [data-part='column'][data-drop-target] {
    outline-color: Highlight;
  }

  .board-demo__board [data-drop-before]::before,
  .board-demo__board [data-part='column'][data-drop-end]::after {
    border-color: Highlight;
  }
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

[data-board-part='move-notice'][data-tone='warning'] {
  font-weight: 600;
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

[data-board-list] [role='option'][aria-selected='true'] {
  font-weight: 600;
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
