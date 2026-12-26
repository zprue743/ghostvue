<script setup lang="ts">
import { ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostFloatingActionBar,
  GhostKbd,
  type GhostFloatingActionBarExposed,
} from '@ghostvue/themes'

interface Message {
  id: number
  subject: string
  selected: boolean
}

const subjects = [
  'Your order has shipped',
  'Notes from Tuesday',
  'Welcome to the team',
  'Password changed',
  'Photos from the trip',
  'New sign-in from Chicago',
  'Lunch on Friday?',
  'Receipt for your payment',
  'Weekly report',
  'Room change',
]

const messages = ref<Message[]>(
  subjects.map((subject, index) => ({ id: index, subject, selected: false })),
)
const root = useTemplateRef<HTMLElement>('root')
const heading = useTemplateRef<HTMLElement>('heading')
const bar = useTemplateRef<GhostFloatingActionBarExposed>('bar')

// The message that takes the place of the first archived one, or null.
const nextId = shallowRef<number | null>(null)

/*
 * A letter on its own is safe here: it only works while focus is in the list,
 * and the list has nothing to type in.
 */
function handleKey(event: KeyboardEvent): void {
  if (event.key.toLowerCase() !== 'a') return
  if (event.ctrlKey || event.metaKey || event.altKey) return
  event.preventDefault()
  bar.value?.focus()
}

function archive(): void {
  const first = messages.value.findIndex(({ selected }) => selected)
  messages.value = messages.value.filter(({ selected }) => !selected)
  nextId.value = (messages.value[first] ?? messages.value.at(-1))?.id ?? null
}

function clear(): void {
  nextId.value = null
  for (const message of messages.value) message.selected = false
}

/*
 * After Archive the message that focus came from is gone, so focus goes to the
 * one that took its place. After Clear, null sends it back where it came from.
 */
function returnFocus(): HTMLElement | null {
  if (messages.value.length === 0) return heading.value
  return (
    root.value?.querySelector<HTMLElement>(
      `[data-message="${String(nextId.value)}"]`,
    ) ?? null
  )
}
</script>

<template>
  <div ref="root" class="inbox">
    <p ref="heading" class="inbox__heading" tabindex="-1">Inbox</p>
    <p class="inbox__hint">
      With a message selected, press <GhostKbd>A</GhostKbd> in the list to go to
      the actions.
    </p>
    <div class="inbox__scroll" role="region" aria-label="Inbox">
      <ul class="inbox__messages" aria-label="Messages" @keydown="handleKey">
        <li v-for="message in messages" :key="message.id">
          <label class="inbox__message">
            <GhostCheckbox
              v-model="message.selected"
              :data-message="message.id"
            />
            {{ message.subject }}
          </label>
        </li>
      </ul>

      <GhostFloatingActionBar
        ref="bar"
        :open="messages.some(({ selected }) => selected)"
        label="Message actions"
        :return-focus="returnFocus"
      >
        <template #summary>
          {{ messages.filter(({ selected }) => selected).length }} selected
        </template>
        <GhostButton size="sm" @click="archive">Archive</GhostButton>
        <GhostButton size="sm" variant="ghost" tone="neutral" @click="clear">
          Clear selection
        </GhostButton>
      </GhostFloatingActionBar>
    </div>
  </div>
</template>

<style scoped>
.inbox {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 30rem;
}

.inbox__heading {
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}

.inbox__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
  margin: 0;
}

.inbox__scroll {
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  max-block-size: 16rem;
  overflow-y: auto;
  padding: var(--ghost-space-inset-sm);
}

.inbox__messages {
  list-style: none;
  margin: 0;
  padding: 0;
}

.inbox__message {
  align-items: center;
  display: flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  min-block-size: var(--ghost-control-size-md-min);
}
</style>
