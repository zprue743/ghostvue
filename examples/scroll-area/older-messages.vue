<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostChatMessage,
  GhostScrollArea,
  type GhostScrollAreaExposed,
} from '@ghostvue/themes'

interface Message {
  id: number
  mine: boolean
  text: string
}

const PAGE = 10
const lines = [
  'The import finished, but three rows were skipped.',
  'Which ones?',
  'The ones without an email address. The report lists them with their row numbers, so you can fix the file and import only those.',
  'Fixed. I sent you the new file.',
] as const

function message(id: number): Message {
  const index = id % lines.length
  return {
    id,
    mine: index % 2 === 1,
    text: `${String(id)}. ${lines[index] ?? ''}`,
  }
}

// Messages 1 to 60 exist. The chat starts with the last ten.
const messages = ref(Array.from({ length: PAGE }, (_, i) => message(51 + i)))
const oldest = computed(() => messages.value[0]?.id ?? 1)
const loading = ref(false)
const status = ref('')
const area = useTemplateRef<GhostScrollAreaExposed>('area')

/** Changes the list and leaves `anchor` where the reader sees it. */
async function keepPlace(
  scroller: HTMLElement,
  anchor: HTMLElement,
  change: () => void,
): Promise<void> {
  const before = anchor.getBoundingClientRect().top
  change()
  await nextTick()
  const moved = anchor.getBoundingClientRect().top - before
  scroller.scrollTo({ top: scroller.scrollTop + moved, behavior: 'instant' })
}

/** The first message that the reader can see, at least in part. */
function firstInView(scroller: HTMLElement): HTMLElement | undefined {
  const { top } = scroller.getBoundingClientRect()
  return [...scroller.querySelectorAll<HTMLElement>('li')].find(
    (item) => item.getBoundingClientRect().bottom > top,
  )
}

/** Stands in for a request. */
async function fetchBefore(id: number): Promise<Message[]> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const count = Math.min(PAGE, id - 1)
  return Array.from({ length: count }, (_, i) => message(id - count + i))
}

async function loadOlder(): Promise<void> {
  loading.value = true
  const older = await fetchBefore(oldest.value)
  loading.value = false
  // Measure now and not before the request: the reader may have moved on.
  const scroller = area.value?.element
  const anchor = scroller && firstInView(scroller)
  if (!scroller || !anchor || older.length === 0) {
    status.value = 'This is the start of the conversation.'
    return
  }
  await keepPlace(scroller, anchor, () => {
    messages.value = [...older, ...messages.value]
  })
  status.value = `${String(older.length)} older messages added.`
}

function receive(): void {
  messages.value.push(message((messages.value.at(-1)?.id ?? 0) + 1))
}
</script>

<template>
  <div class="chat">
    <!-- Outside the list, so it stays in place and keeps focus. -->
    <div class="chat__toolbar">
      <GhostButton
        size="sm"
        variant="outline"
        tone="neutral"
        :loading="loading"
        @click="loadOlder"
      >
        Load older messages
      </GhostButton>
      <GhostButton size="sm" variant="ghost" tone="neutral" @click="receive">
        Receive a message
      </GhostButton>
    </div>
    <GhostScrollArea
      ref="area"
      stick-to-bottom
      label="Conversation"
      class="chat__scroller"
    >
      <!-- Keyed by id: a message stays the same element when older ones arrive. -->
      <ol class="chat__list" role="list">
        <li v-for="item in messages" :key="item.id">
          <GhostChatMessage :side="item.mine ? 'end' : 'start'">
            {{ item.text }}
          </GhostChatMessage>
        </li>
      </ol>
    </GhostScrollArea>
    <p class="chat__status" role="status">{{ status }}</p>
  </div>
</template>

<style scoped>
.chat {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.chat__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.chat__scroller {
  block-size: 18rem;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  /* `keepPlace` corrects the position; the browser must not do it again. */
  overflow-anchor: none;
}

.chat__list {
  display: grid;
  gap: var(--ghost-space-gap-md);
  list-style: none;
  margin: 0;
  padding: var(--ghost-space-inset-sm);
}

.chat__list > li {
  margin: 0;
}

.chat__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
}
</style>
