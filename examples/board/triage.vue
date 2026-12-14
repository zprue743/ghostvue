<script setup lang="ts">
/*
 * The opt-in board recipe themes the headless board from its documented
 * hooks: the scrolling column layout, sticky headings, the card frame with
 * its pending and failed states, and the Move to… dialog's Cancel and alert
 * tones. It needs a palette and `base.css` (or `default.css`) and a theme
 * scope around the board: `.ghost-theme` on the app, or `.ghost-themed-scope`
 * here. `@ghostvue/themes` never loads it for you.
 */
import '@ghostvue/themes/recipes/board.css'
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
} from '@ghostvue/themes'
import {
  GhostBoard,
  type BoardCard,
  type BoardColumn,
  type BoardExposed,
  type BoardMoveNotice,
  type BoardMoveOutcome,
  type BoardMoveRequest,
} from '@ghostvue/vue'

/*
 * A themed triage board: the headless GhostBoard styled by the board recipe.
 * The recipe draws the card frame, so cards render plain content with a
 * themed badge and menu; the built-in Move to… dialog picks up the dialog,
 * field, select, alert and button recipes through the theme scope. Same-
 * column reorders slide with the motion tokens, which the recipe leaves to
 * the app. The page owns the issues and their order.
 */

type Kind = 'Bug' | 'Feature' | 'Docs' | 'Chore'

interface Issue extends BoardCard {
  readonly kind: Kind
}

const columns: readonly BoardColumn[] = [
  { id: 'triage', title: 'Triage' },
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const issues = shallowRef<readonly Issue[]>([
  { id: 'crash', columnId: 'triage', title: 'Crash on save', kind: 'Bug' },
  { id: 'csv', columnId: 'triage', title: 'Add CSV export', kind: 'Feature' },
  { id: 'docs', columnId: 'todo', title: 'Update docs', kind: 'Docs' },
  { id: 'auth', columnId: 'todo', title: 'Refactor auth', kind: 'Chore' },
  { id: 'deps', columnId: 'todo', title: 'Bump dependencies', kind: 'Chore' },
  { id: 'tests', columnId: 'todo', title: 'Write e2e tests', kind: 'Chore' },
  { id: 'login', columnId: 'todo', title: 'Fix login', kind: 'Bug' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue', kind: 'Chore' },
])

const tones = {
  Bug: 'danger',
  Feature: 'accent',
  Docs: 'success',
  Chore: 'neutral',
} as const

const board = useTemplateRef<BoardExposed>('board')
// The dialog and select lists teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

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

async function requestMove(
  request: BoardMoveRequest,
): Promise<BoardMoveOutcome> {
  // Stand-in for a network save.
  await new Promise((resolve) => setTimeout(resolve, 300))
  if (request.cardId === 'crash' && request.toColumnId === 'done') {
    return {
      status: 'rejected',
      message: 'Crash on save needs a fix version before it can be done.',
    }
  }
  issues.value = applyMove(issues.value, request)
  return { status: 'accepted' }
}

const workInProgressLimit = 1

/* Guidance only: the move stays available, and the app could still reject it. */
function describeMove(request: BoardMoveRequest): BoardMoveNotice | undefined {
  if (request.toColumnId !== 'doing' || request.fromColumnId === 'doing') {
    return undefined
  }
  const count = issues.value.filter(
    (issue) => issue.columnId === 'doing',
  ).length
  if (count < workInProgressLimit) return undefined
  return {
    tone: 'warning',
    message: `In progress already has ${String(count)} of ${String(workInProgressLimit)} cards.`,
  }
}

/*
 * A teammate re-ranks Fix login to fourth in To do. The board slides it from
 * wherever it is on screen, keeps focus on its Move to… button when that
 * button had focus, and the page announces the new position.
 */
function teammateRanksLogin(): void {
  const rest = issues.value.filter((issue) => issue.id !== 'login')
  const login = issues.value.find((issue) => issue.id === 'login')
  if (!login) return
  const todo = rest.filter((issue) => issue.columnId === 'todo')
  const anchor = todo[3]
  const at = anchor ? rest.indexOf(anchor) : rest.length
  issues.value = [
    ...rest.slice(0, at),
    { ...login, columnId: 'todo' },
    ...rest.slice(at),
  ]
  const total = todo.length + 1
  const position = Math.min(4, total)
  board.value?.announce(
    `A teammate moved Fix login to To do, ${String(position)} of ${String(total)}.`,
  )
}
</script>

<template>
  <div class="triage ghost-themed-scope">
    <div class="triage__toolbar">
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        @click="teammateRanksLogin"
        >Teammate ranks Fix login 4th</GhostButton
      >
    </div>
    <GhostBoard
      ref="board"
      class="triage__board"
      aria-label="Triage board"
      :heading-level="2"
      :columns="columns"
      :cards="issues"
      :request-move="requestMove"
      :describe-move="describeMove"
      :portal-to="portalHost ?? 'body'"
      move-transition="triage-move"
      pointer-drag
    >
      <template #card="{ card }">
        <div class="triage__card">
          <span class="triage__title">{{ card.title }}</span>
          <span class="triage__meta">
            <GhostBadge :tone="tones[card.kind]">{{ card.kind }}</GhostBadge>
            <GhostDropdownMenu>
              <GhostDropdownMenuTrigger
                :as="GhostButton"
                variant="ghost"
                tone="neutral"
                size="sm"
                :aria-label="`More actions for ${card.title}`"
                >More</GhostDropdownMenuTrigger
              >
              <GhostDropdownMenuContent placement="bottom-end" :offset="4">
                <GhostDropdownMenuItem
                  v-if="card.columnId !== 'done'"
                  @select="board?.openMove(card.id, { toColumnId: 'done' })"
                  >Move to Done…</GhostDropdownMenuItem
                >
                <GhostDropdownMenuItem
                  v-if="card.columnId !== 'triage'"
                  @select="board?.openMove(card.id, { toColumnId: 'triage' })"
                  >Return to Triage…</GhostDropdownMenuItem
                >
              </GhostDropdownMenuContent>
            </GhostDropdownMenu>
          </span>
        </div>
      </template>
    </GhostBoard>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<!--
  Unscoped: the board renders the cards and the move button itself, so their
  elements never carry this file's scoped attribute. Layout, cards and the
  dialog come from the board recipe; this block only arranges the page and
  the card content, and animates reorders.
-->
<style>
.triage {
  display: grid;
  /* One shrinkable track, so wide boards scroll inside the region. */
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.triage__toolbar {
  display: flex;
  justify-content: flex-end;
}

.triage__card {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.triage__title {
  color: var(--ghost-text-default);
  font-weight: 600;
}

.triage__meta {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}

/*
 * Pointer drag hooks, styled by this example until the board recipe styles
 * them: the dragged card follows the pointer with `translate`, and the drop
 * indicators are pseudo-elements that take no layout space.
 */
.triage__board [data-part='column'],
.triage__board [data-part='card'] {
  position: relative;
}

.triage__board [data-part='card'][data-dragging] {
  box-shadow: var(--ghost-elevation-3-shadow);
  cursor: grabbing;
  translate: var(--ghost-board-drag-x) var(--ghost-board-drag-y);
  z-index: 2;
}

.triage__board [data-part='column'][data-drop-target] {
  outline: var(--ghost-focus-ring-width) dashed var(--ghost-border-primary);
  outline-offset: calc(-1 * var(--ghost-focus-ring-width));
}

.triage__board [data-part='column'][data-drop-notice='warning'] {
  outline-color: var(--ghost-status-warning-border);
}

.triage__board [data-drop-before]::before,
.triage__board [data-part='column'][data-drop-end]::after {
  border-block-start: var(--ghost-focus-ring-width) solid
    var(--ghost-border-primary);
  content: '';
  inset-inline: 0;
  pointer-events: none;
  position: absolute;
}

.triage__board [data-drop-before]::before {
  inset-block-start: calc(-0.5 * var(--ghost-space-gap-sm) - 1px);
}

.triage__board [data-part='column'][data-drop-end]::after {
  inset-block-end: var(--ghost-space-inset-xs);
  inset-inline: var(--ghost-space-inset-sm);
}

/* While dragging, the notice tone wins over a late rejection's styling. */
.triage__board [data-drop-notice='warning'] [data-part='move-status'] {
  color: var(--ghost-status-warning-fg);
}

.triage__board [data-drop-notice='info'] [data-part='move-status'] {
  color: var(--ghost-status-info-fg);
}

@media (forced-colors: active) {
  .triage__board [data-part='column'][data-drop-target] {
    outline-color: Highlight;
  }

  .triage__board [data-drop-before]::before,
  .triage__board [data-part='column'][data-drop-end]::after {
    border-color: Highlight;
  }
}

/* Same-column reorders slide; the board adds this class while a card moves. */
.triage-move-move {
  transition: transform var(--ghost-motion-duration-slow)
    var(--ghost-motion-easing-standard);
}

@media (prefers-reduced-motion: reduce) {
  .triage-move-move {
    transition: none;
  }
}
</style>
