<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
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
 * A themed triage board. @ghostvue/themes has no board recipe, so the board
 * is the headless GhostBoard: cards render themed GhostCard content, the
 * built-in Move to… dialog picks up the dialog, field, select, alert and
 * button recipes through a theme scope, and same-column reorders slide with
 * the motion tokens. The page owns the issues and their order.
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
    >
      <template #card="{ card, pending }">
        <GhostCard class="triage__card" :data-pending="pending || undefined">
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
        </GhostCard>
      </template>
    </GhostBoard>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<!--
  Unscoped: the board renders the cards, the move button and the dialog
  itself, so their elements never carry this file's scoped attribute.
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

.triage__board [data-part='region'] {
  /* Contains the visually hidden text inside cards, so it scrolls with them. */
  position: relative;
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-auto-columns: minmax(13rem, 1fr);
  grid-auto-flow: column;
  overflow: auto;
  padding: var(--ghost-space-inset-2xs);
}

.triage__board [data-part='column'] {
  align-content: start;
  background: var(--ghost-surface-muted-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-muted);
  border-radius: var(--ghost-radius-lg);
  display: grid;
  gap: var(--ghost-space-gap-sm);
  padding: var(--ghost-space-inset-sm);
}

.triage__board [data-part='column-heading'] {
  align-items: baseline;
  color: var(--ghost-text-default);
  display: flex;
  font-size: var(--ghost-control-size-md-font);
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
  margin: 0;
}

.triage__board [data-part='column-count'],
.triage__board [data-part='column-empty'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
  font-weight: normal;
}

.triage__board [data-part='cards'] {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.triage__board [data-part='card'] {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  justify-items: start;
  border-radius: var(--ghost-radius-md);
}

.triage__board [data-part='card-content'] {
  justify-self: stretch;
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

/* The board's own action uses the shared small control size. */
.triage__board [data-part='move-button'] {
  background: var(--ghost-action-neutral-bg);
  border: var(--ghost-border-hairline-width) solid
    var(--ghost-action-neutral-border);
  border-radius: var(--ghost-action-radius);
  color: var(--ghost-action-neutral-fg);
  cursor: pointer;
  font: inherit;
  font-size: var(--ghost-control-size-sm-font);
  min-block-size: var(--ghost-control-size-sm-min);
  padding-inline: var(--ghost-control-size-sm-padding-inline);
}

.triage__board [data-part='move-button']:hover {
  background: var(--ghost-action-neutral-bg-hover);
}

.triage__board [data-part='move-button']:focus-visible {
  outline: 2px solid var(--ghost-border-focus);
  outline-offset: 2px;
}

.triage__board [data-part='move-status'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-control-size-sm-font);
}

.triage__board [data-move-error] [data-part='move-status'] {
  color: var(--ghost-text-danger);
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

/* Headless parts carry no data-variant, so the secondary button is styled here. */
[data-board-part='dialog'] form {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

[data-board-part='move-cancel'] {
  background-color: var(--ghost-action-neutral-bg);
  background-image: none;
  border-color: var(--ghost-action-neutral-border);
  color: var(--ghost-action-neutral-fg);
}

[data-board-part='move-error'] {
  border-color: var(--ghost-status-danger-border);
  color: var(--ghost-status-danger-fg);
}
</style>
