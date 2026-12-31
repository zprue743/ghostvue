<script setup lang="ts">
import {
  onBeforeUnmount,
  reactive,
  ref,
  shallowReactive,
  shallowRef,
  useId,
  useTemplateRef,
} from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostAvatar,
  GhostButton,
  GhostChatMessage,
  GhostCitation,
  GhostLink,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  GhostReasoning,
  GhostScrollArea,
  GhostToolCall,
  type GhostChatMessageStatus,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
  type GhostToolCallDecideEvent,
  type GhostToolCallStatus,
} from '@ghostvue/themes'

const release = {
  href: 'https://tideline.example/checkout-api/deployments/28',
  title: 'Production deployment · v2.8.0',
  description:
    'The rollout started at 14:05 UTC. All instances were live three minutes later.',
}
const traffic = {
  href: 'https://tideline.example/checkout-api/traffic',
  title: 'Error rates · checkout-api',
  description:
    'Of 12,000 requests since the rollout, 6 returned a server error. The alert threshold is 1%.',
}

interface Message {
  id: number
  author: 'You' | 'Tideline'
  text: string
  status: GhostChatMessageStatus
  steps?: string[]
  call?: {
    name: string
    input: string
    status: GhostToolCallStatus
    output?: string
  }
  source?: typeof release
  stopped?: boolean
}

const messages = shallowReactive<Message[]>([
  {
    id: 1,
    author: 'You',
    text: 'Which release is live in production?',
    status: 'complete',
  },
  {
    id: 2,
    author: 'Tideline',
    status: 'complete',
    steps: [
      'Matched checkout-api to the production channel.',
      'Checked the latest rollout in us-east.',
    ],
    call: {
      name: 'Read deployment',
      input: 'checkout-api · production',
      status: 'complete',
      output: 'v2.8.0 · Live · us-east · 14:08 UTC',
    },
    text: 'checkout-api v2.8.0 went live in us-east at 14:08 UTC. The rollout took three minutes.',
    source: release,
  },
])
let nextId = 3
const current = shallowRef<Message>()
const following = ref(true)
const composer = useTemplateRef<GhostPromptComposerExposed>('composer')
const hint = useId()
const announcement = ref('')
let clearNotice: ReturnType<typeof setTimeout> | undefined
let timer: ReturnType<typeof setTimeout> | undefined

// Only milestones reach the live region. Clear first so repeated notices are read.
function announce(text: string): void {
  clearTimeout(clearNotice)
  announcement.value = ''
  clearNotice = setTimeout(() => {
    announcement.value = text
    clearNotice = setTimeout(() => {
      announcement.value = ''
    }, 5000)
  }, 100)
}

// Simulate one outstanding request. A late response must still belong to this reply.
function later(reply: Message, delay: number, step: () => void): void {
  timer = setTimeout(() => {
    if (current.value === reply) step()
  }, delay)
}

function send({ text }: GhostPromptComposerDraft): void {
  const reply = reactive<Message>({
    id: nextId + 1,
    author: 'Tideline',
    text: '',
    status: 'typing',
  })
  messages.push(
    { id: nextId, author: 'You', text: text.trim(), status: 'complete' },
    reply,
  )
  nextId += 2
  current.value = reply
  announce('Tideline is replying')
  later(reply, 650, () => {
    reply.status = 'streaming'
    reply.steps = ['Found the production rollout at 14:08 UTC.']
    later(reply, 750, () => {
      reply.steps?.push('The error rate needs read access to request metrics.')
      reply.call = {
        name: 'Read request metrics',
        input: 'checkout-api · us-east · since 14:08 UTC',
        status: 'awaiting-approval',
      }
      announce('Approval needed to read request metrics')
    })
  })
}

function decide({ callId, input, decision }: GhostToolCallDecideEvent): void {
  const reply = current.value
  const call = reply?.call
  // Compare with the exact request on screen. A real server must check approval too.
  if (!reply || !call || callId !== String(reply.id) || input !== call.input)
    return
  if (decision === 'reject') {
    call.status = 'rejected'
    reply.text = 'I left the metrics private. No request data was read.'
    finish(reply)
    return
  }
  call.status = 'running'
  later(reply, 850, () => {
    call.output = '12,000 requests · 6 server errors'
    call.status = 'complete'
    const words =
      'Six of 12,000 requests failed since the rollout. The error rate is 0.05%, well below the 1% alert threshold.'.split(
        ' ',
      )
    const stream = (): void => {
      const word = words.shift()
      if (word === undefined) {
        reply.source = traffic
        finish(reply)
        return
      }
      reply.text += (reply.text ? ' ' : '') + word
      later(reply, 75, stream)
    }
    stream()
  })
}

function finish(reply: Message): void {
  reply.status = 'complete'
  current.value = undefined
  announce(reply.stopped ? 'Reply stopped' : 'Tideline replied')
}

function stop(): void {
  const reply = current.value
  if (!reply) return
  clearTimeout(timer)
  if (reply.status === 'typing') messages.pop()
  if (reply.call && reply.call.status !== 'complete')
    reply.call.status = 'cancelled'
  reply.stopped = true
  finish(reply)
}

function jump(event: MouseEvent): void {
  if (
    event.currentTarget instanceof HTMLElement &&
    event.currentTarget.matches(':focus-visible')
  ) {
    composer.value?.focus()
  }
  following.value = true
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(clearNotice)
})
</script>

<template>
  <section aria-label="Tideline assistant">
    <GhostScrollArea
      v-model:stuck="following"
      stick-to-bottom
      label="Conversation"
    >
      <ol role="list">
        <!-- The live reply's slots read its reactive text. Settled rows keep their VNodes. -->
        <li
          v-for="message in messages"
          :key="message.id"
          v-memo="[message.status, message.source, message.stopped]"
        >
          <GhostChatMessage
            :side="message.author === 'You' ? 'end' : 'start'"
            :status="message.status"
            typing-label="Tideline is typing"
          >
            <template v-if="message.author === 'Tideline'" #avatar>
              <GhostAvatar name="Tideline" size="sm" aria-hidden="true">
                <template #fallback>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                  >
                    <path
                      d="M2 8c5 0 5-5 10-5m-10 9c7 0 8-8 16-8M3 16c7 0 8-8 15-8m-9 9c3-1 5-5 9-5"
                    />
                  </svg>
                </template>
              </GhostAvatar>
            </template>
            <template #header
              ><strong>{{ message.author }}</strong></template
            >
            <GhostReasoning
              v-if="message.steps"
              :status="
                message.status === 'streaming' && !message.text
                  ? 'streaming'
                  : 'complete'
              "
            >
              <div v-for="step in message.steps" :key="step">{{ step }}</div>
            </GhostReasoning>
            <GhostToolCall
              v-if="message.call"
              :call-id="String(message.id)"
              v-bind="message.call"
              @decide="decide"
            />
            <span v-if="message.text"
              >{{ message.text
              }}<template v-if="message.source">
                <GhostCitation
                  :index="1"
                  v-bind="message.source"
                  target="_blank" /></template
            ></span>
            <template v-if="message.stopped || message.source" #footer>
              <GhostLink
                v-if="message.source"
                :href="message.source.href"
                target="_blank"
              >
                [1] {{ message.source.title }}
              </GhostLink>
              <span v-else>Stopped</span>
            </template>
          </GhostChatMessage>
        </li>
      </ol>
    </GhostScrollArea>
    <GhostButton
      v-if="!following"
      size="sm"
      tone="neutral"
      variant="outline"
      @click="jump"
      >Jump to latest</GhostButton
    >
    <GhostVisuallyHidden role="status" aria-atomic="true">{{
      announcement
    }}</GhostVisuallyHidden>
    <GhostPromptComposer
      ref="composer"
      default-value="Check for errors since the rollout."
      :busy="!!current"
      @send="send"
      @stop="stop"
    >
      <GhostPromptComposerInput
        aria-label="Message"
        :aria-describedby="hint"
        placeholder="Ask about checkout-api"
        enterkeyhint="send"
      />
      <div>
        <small :id="hint">Shift+Enter for a new line</small>
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
  </section>
</template>

<style scoped>
section {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 42rem;
}

section > :first-child {
  max-block-size: 26rem;
}

ol {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-lg);
  list-style: none;
  margin: 0;
  padding: var(--ghost-space-inset-xs);
}

li {
  margin: 0;
}

li span {
  white-space: pre-wrap;
}

section > button {
  justify-self: center;
}

form > div {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

small {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin-inline-end: auto;
}
</style>
