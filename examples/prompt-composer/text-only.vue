<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  type GhostPromptComposerDraft,
} from '@ghostvue/themes'

interface Entry {
  id: number
  author: 'You' | 'Assistant'
  text: string
}

const REPLY =
  'Low tide is at 14:20 today and at 02:45 tomorrow. The sandbar is dry for ' +
  'about an hour on either side, so leave the island by 15:15 at the latest.'

let nextId = 3
const log = ref<Entry[]>([
  { id: 1, author: 'You', text: 'Can we walk to the island today?' },
  { id: 2, author: 'Assistant', text: 'Yes, at low tide. When do you leave?' },
])
const replying = ref(false)
const announcement = ref('')

let timer: ReturnType<typeof setInterval> | undefined

function finish(text: string): void {
  clearInterval(timer)
  replying.value = false
  announcement.value = text
}

function send({ text }: GhostPromptComposerDraft): void {
  log.value.push({ id: nextId++, author: 'You', text: text.trim() })
  log.value.push({ id: nextId++, author: 'Assistant', text: '' })
  const words = REPLY.split(' ')
  let shown = 0
  replying.value = true
  announcement.value = 'Assistant is replying'
  timer = setInterval(() => {
    shown += 1
    const reply = log.value.at(-1)
    if (reply) reply.text = words.slice(0, shown).join(' ')
    if (shown === words.length) finish('Assistant replied')
  }, 120)
}

onBeforeUnmount(() => {
  clearInterval(timer)
})
</script>

<template>
  <section class="composer-text" aria-label="Tide chat">
    <ol class="composer-text__log" role="list">
      <li v-for="entry in log" :key="entry.id">
        <strong>{{ entry.author }}</strong>
        <span>{{ entry.text || '…' }}</span>
      </li>
    </ol>
    <GhostVisuallyHidden role="status">{{ announcement }}</GhostVisuallyHidden>
    <GhostPromptComposer
      :busy="replying"
      @send="send"
      @stop="finish('Reply stopped')"
    >
      <GhostPromptComposerInput
        aria-label="Message"
        placeholder="Ask about the tides"
        enterkeyhint="send"
      />
      <div class="composer-text__tools">
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
  </section>
</template>

<style scoped>
.composer-text {
  display: grid;
  gap: var(--ghost-space-gap-md);
  max-inline-size: 36rem;
}

.composer-text__log {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.composer-text__log > li {
  display: grid;
  margin: 0;
}

.composer-text__tools {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
