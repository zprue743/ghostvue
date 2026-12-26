<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostChatMessage,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  type GhostChatMessageStatus,
  type GhostPromptComposerDraft,
} from '@ghostvue/themes'

interface Message {
  id: number
  author: 'You' | 'Assistant'
  text: string
  status: GhostChatMessageStatus
  stopped?: boolean
}

let nextId = 3
const messages = ref<Message[]>([
  {
    id: 1,
    author: 'You',
    text: 'Can we walk to the island today?',
    status: 'complete',
  },
  {
    id: 2,
    author: 'Assistant',
    text: 'Yes, at low tide. When do you leave?',
    status: 'complete',
  },
])
const announcement = ref('')

/*
 * Every reply has its own message id and its own controller. A chunk goes to
 * the message with that id, and only while that controller is not aborted, so
 * a chunk that comes in after Stop changes neither the stopped reply nor the
 * next one.
 */
interface Reply {
  messageId: number
  controller: AbortController
}
const reply = shallowRef<Reply | null>(null)

/** Stands in for a streamed response: chunks of uneven size and spacing. */
async function* fetchReply(): AsyncGenerator<string> {
  const chunks: [delay: number, text: string][] = [
    [600, 'Low'],
    [90, ' tide is at 14:20 today'],
    [320, ' and at'],
    [40, ' 02:45 tomorrow.'],
    [500, ' The sandbar is dry for about an hour'],
    [120, ' on either side,'],
    [280, ' so leave the island'],
    [60, ' by'],
    [420, ' 15:15 at the latest.'],
  ]
  for (const [delay, text] of chunks) {
    await new Promise((resolve) => setTimeout(resolve, delay))
    yield text
  }
}

async function send({ text }: GhostPromptComposerDraft): Promise<void> {
  messages.value.push({
    id: nextId++,
    author: 'You',
    text: text.trim(),
    status: 'complete',
  })

  const messageId = nextId++
  const controller = new AbortController()
  messages.value.push({
    id: messageId,
    author: 'Assistant',
    text: '',
    status: 'typing',
  })
  reply.value = { messageId, controller }
  announcement.value = 'Assistant is replying'

  // A real app passes `controller.signal` to `fetch` as well.
  for await (const chunk of fetchReply()) {
    if (controller.signal.aborted) return
    const message = messages.value.find(({ id }) => id === messageId)
    if (!message) return
    message.status = 'streaming'
    message.text += chunk
  }
  if (controller.signal.aborted) return
  const message = messages.value.find(({ id }) => id === messageId)
  if (message) message.status = 'complete'
  reply.value = null
  announcement.value = 'Assistant replied'
}

/** Stop can come twice for one reply; the second time there is no reply. */
function stop(): void {
  if (!reply.value) return
  const { messageId, controller } = reply.value
  controller.abort()
  reply.value = null
  const message = messages.value.find(({ id }) => id === messageId)
  if (message?.status === 'typing') {
    // Nothing has arrived, so there is nothing to keep.
    messages.value = messages.value.filter(({ id }) => id !== messageId)
  } else if (message) {
    message.status = 'complete'
    message.stopped = true
  }
  announcement.value = 'Reply stopped'
}

onBeforeUnmount(() => {
  reply.value?.controller.abort()
})
</script>

<template>
  <section class="composer-text" aria-label="Tide chat">
    <ol class="composer-text__log" role="list">
      <li v-for="message in messages" :key="message.id">
        <GhostChatMessage
          :side="message.author === 'You' ? 'end' : 'start'"
          :status="message.status"
          typing-label="Assistant is typing"
        >
          <template #header>{{ message.author }}</template>
          {{ message.text }}
          <template v-if="message.stopped" #footer>Stopped</template>
        </GhostChatMessage>
      </li>
    </ol>
    <GhostVisuallyHidden role="status">{{ announcement }}</GhostVisuallyHidden>
    <GhostPromptComposer :busy="reply !== null" @send="send" @stop="stop">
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
  gap: var(--ghost-space-gap-md);
  list-style: none;
  margin: 0;
  padding: 0;
}

.composer-text__log > li {
  margin: 0;
}

.composer-text__tools {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
