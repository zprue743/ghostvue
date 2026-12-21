<script setup>
/*
 * 0.7.0 GhostBoard pointer dragging, consumed from the packed tarballs
 * through public imports only. GhostBoard is headless, so it comes from
 * `@ghostvue/vue`. The board does not set `pointer-drag`: dragging is on by
 * default in 0.7.0, and this recipe is how the smoke test notices if a
 * packed build ships the old opt-in default.
 *
 * The app applies an accepted move to its own records and lists each
 * request as text, so `mount.mjs` can check what a drop proposed and that
 * Escape during a drag proposes nothing.
 */
import { shallowRef } from 'vue'

import { GhostBoard } from '@ghostvue/vue'

const columns = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

const cards = shallowRef([
  { id: 'login', columnId: 'todo', title: 'Fix login' },
  { id: 'docs', columnId: 'todo', title: 'Update docs' },
  { id: 'vue', columnId: 'doing', title: 'Upgrade Vue' },
])

const requests = shallowRef([])

/* Removes the card, then inserts it before the named card or at the end. */
function applyMove(list, request) {
  const moving = list.find((card) => card.id === request.cardId)
  if (!moving) return list
  const rest = list.filter((card) => card.id !== request.cardId)
  const moved = { ...moving, columnId: request.toColumnId }
  const { placement } = request
  let at = rest.length
  if (placement.kind === 'before') {
    const anchor = rest.findIndex((card) => card.id === placement.cardId)
    if (anchor >= 0) at = anchor
  } else {
    rest.forEach((card, index) => {
      if (card.columnId === request.toColumnId) at = index + 1
    })
  }
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

async function requestMove(request) {
  const { placement } = request
  const where =
    placement.kind === 'before' ? `before ${placement.cardId}` : 'end'
  requests.value = [
    ...requests.value,
    `${request.cardId}: ${request.fromColumnId} to ${request.toColumnId}, ${where}`,
  ]
  // Acceptance means the records changed, so apply before answering.
  cards.value = applyMove(cards.value, request)
  return { status: 'accepted' }
}
</script>

<template>
  <section data-smoke="board-host">
    <GhostBoard
      aria-label="Sprint board"
      :columns="columns"
      :cards="cards"
      :request-move="requestMove"
    />
    <ol data-smoke="board-requests">
      <li v-for="(line, index) in requests" :key="index">{{ line }}</li>
    </ol>
  </section>
</template>
