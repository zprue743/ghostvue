<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostInlineAlert,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerSubmit,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
} from '@ghostvue/themes'

interface Entry {
  id: number
  text: string
  status: 'sending' | 'sent' | 'failed'
}

const draft = ref('Is the harbor open on Sunday?')
const log = ref<Entry[]>([])
const notice = ref('')
const composer = useTemplateRef<GhostPromptComposerExposed>('composer')

const timers = new Set<ReturnType<typeof setTimeout>>()
let nextId = 1

/** A stand-in for your request: everything but a retry fails. */
function request(id: number, done: () => void): void {
  const timer = setTimeout(() => {
    timers.delete(timer)
    done()
  }, 700)
  timers.add(timer)
  setStatus(id, 'sending')
}

function setStatus(id: number, status: Entry['status']): void {
  const entry = log.value.find((candidate) => candidate.id === id)
  if (entry) entry.status = status
}

function send({ text }: GhostPromptComposerDraft): void {
  const id = nextId++
  notice.value = ''
  log.value.push({ id, text, status: 'sending' })
  request(id, () => {
    if (draft.value === '') {
      // Nothing new was written: put the draft back where it came from.
      log.value = log.value.filter((entry) => entry.id !== id)
      draft.value = text
      notice.value = 'Not sent. Your message is back in the field.'
    } else {
      // Never replace what the person is writing now.
      setStatus(id, 'failed')
      notice.value = 'Not sent. You can retry it above.'
    }
  })
}

function retry(id: number, event: MouseEvent): void {
  const button = event.currentTarget
  // The button goes away. A key press moves focus to the field first; a tap
  // leaves it alone, so that no on-screen keyboard opens.
  if (button instanceof HTMLElement && button.matches(':focus-visible')) {
    composer.value?.focus()
  }
  notice.value = ''
  request(id, () => {
    setStatus(id, 'sent')
  })
}

onBeforeUnmount(() => {
  for (const timer of timers) clearTimeout(timer)
})

const labels = { sending: 'Sending…', sent: 'Sent', failed: 'Not sent' }
</script>

<template>
  <div
    class="composer-failed"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      max-inline-size: 36rem;
      grid-template-columns: minmax(0, 1fr);
      font-size: var(--ghost-type-size-sm);
    "
  >
    <ol
      class="composer-failed__log"
      style="
        gap: var(--ghost-space-gap-sm);
        list-style: none;
        margin: 0;
        padding: 0;
      "
      role="list"
      aria-label="Messages"
    >
      <li v-for="entry in log" :key="entry.id">
        <span
          class="composer-failed__text"
          style="overflow-wrap: anywhere; white-space: pre-wrap"
          dir="auto"
          >{{ entry.text }}</span
        >
        <span
          class="composer-failed__status"
          style="color: var(--ghost-text-muted)"
          >{{ labels[entry.status] }}</span
        >
        <GhostButton
          v-if="entry.status === 'failed'"
          size="sm"
          variant="outline"
          tone="neutral"
          :aria-label="`Retry: ${entry.text}`"
          @click="retry(entry.id, $event)"
        >
          Retry
        </GhostButton>
      </li>
    </ol>
    <GhostInlineAlert v-if="notice" tone="danger" role="alert">
      <template #message
        ><bdi>{{ notice }}</bdi></template
      >
    </GhostInlineAlert>
    <GhostPromptComposer ref="composer" v-model="draft" @send="send">
      <GhostPromptComposerInput
        dir="auto"
        aria-label="Message"
        placeholder="Write a message"
        enterkeyhint="send"
      />
      <div
        class="composer-failed__tools"
        style="display: flex; justify-content: flex-end"
      >
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
  </div>
</template>

<style scoped>
ol {
  display: grid;
}

ol:empty {
  display: none;
}

ol > li {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  margin: 0;
}
</style>
