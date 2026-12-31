<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  reactive,
  ref,
  shallowReactive,
  shallowRef,
  useId,
  useTemplateRef,
} from 'vue'

import { GhostVisuallyHidden, useGhostScrollArea } from '@ghostvue/vue'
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
  GhostToolCall,
  type GhostChatMessageStatus,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
  type GhostToolCallDecideEvent,
  type GhostToolCallStatus,
} from '@ghostvue/themes'

const release = {
  href: 'https://tideline.example/checkout-api/deployments/28',
  title: 'Deployment v2.8.0',
  description:
    'The rollout started at 14:05 UTC. All eight instances were live three minutes later.',
}
const traffic = {
  href: 'https://tideline.example/checkout-api/traffic',
  title: 'Error rates · us-east',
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
    text: 'checkout-api v2.8.0 is live in us-east. All eight instances were serving traffic by 14:08 UTC, three minutes after the rollout began.',
    source: release,
  },
])
let nextId = 3
const current = shallowRef<Message>()
// Bind the scroll area to a native host so the memoized list also renders on the server.
const log = useTemplateRef<HTMLElement>('log')
const {
  rootProps,
  stuck: following,
  scrollToBottom,
} = useGhostScrollArea({ stickToBottom: true }, log)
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
  // Settle the new turn before a reader can move back to a previous source.
  // Waiting for the first resize can overwrite that first scroll.
  void nextTick(() => {
    if (current.value === reply && following.value) scrollToBottom()
  })
  announce('Tideline is replying')
  later(reply, 650, () => {
    reply.status = 'streaming'
    reply.steps = ['Found the production rollout at 14:08 UTC.']
    later(reply, 650, () => {
      reply.steps?.push('The error rate needs read access to request metrics.')
      later(reply, 700, () => {
        reply.call = {
          name: 'Read request metrics',
          input: 'checkout-api · us-east · since 14:08 UTC',
          status: 'awaiting-approval',
        }
        announce('Approval needed to read request metrics')
      })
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
    // Paint the first word immediately. When words arrive in a burst, group
    // the rest so a long log only has to check its tab stops once per batch.
    let text = ''
    let nextPaint = 0
    let index = 0
    const stream = (): void => {
      const word = words[index++]
      if (word === undefined) {
        reply.text = text
        reply.source = traffic
        finish(reply)
        return
      }
      text += (text ? ' ' : '') + word
      const now = performance.now()
      if (now >= nextPaint) {
        reply.text = text
        nextPaint = now + 50
      }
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
  scrollToBottom()
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(clearNotice)
})
</script>

<template>
  <section
    aria-label="Tideline assistant"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      grid-template-columns: minmax(0, 1fr);
      margin-inline: auto;
      max-inline-size: 42rem;
    "
  >
    <!-- Reserve scrollbar space even when a lazy route has only loaded the chat recipes. -->
    <div
      ref="log"
      v-bind="rootProps"
      style="
        box-sizing: border-box;
        overscroll-behavior: contain;
        padding-inline-end: var(--ghost-space-inset-scrollbar);
        scrollbar-color: var(--ghost-border-strong) transparent;
      "
      data-themed
      role="region"
      aria-label="Conversation"
    >
      <ol
        role="list"
        style="
          align-content: center;
          box-sizing: border-box;
          display: grid;
          min-block-size: 100%;
          grid-template-columns: minmax(0, 1fr);
          gap: var(--ghost-space-gap-lg);
          list-style: none;
          margin: 0;
          padding: var(--ghost-space-inset-xs);
        "
      >
        <!-- Read each chunk in the live message's slot, outside the list render. -->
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
            <span
              v-if="message.author === 'You'"
              dir="auto"
              style="white-space: pre-wrap"
              >{{ message.text }}</span
            >
            <!-- The resolver loads just the component CSS. Keep the reading size
                 and paragraph spacing when the prose stylesheet is absent. -->
            <div
              v-else
              class="ghost-prose"
              style="font-size: var(--ghost-type-size-lg)"
            >
              <div>
                <GhostReasoning
                  v-if="message.steps"
                  :status="
                    message.status === 'streaming' && !message.call
                      ? 'streaming'
                      : 'complete'
                  "
                >
                  <div v-for="step in message.steps" :key="step">
                    <bdi>{{ step }}</bdi>
                  </div>
                </GhostReasoning>
                <GhostToolCall
                  v-if="message.call"
                  :call-id="String(message.id)"
                  v-bind="message.call"
                  @decide="decide"
                />
              </div>
              <p
                v-if="message.text"
                dir="auto"
                style="margin: var(--ghost-space-gap-sm) 0 0"
              >
                {{ message.text }}
                <GhostCitation
                  v-if="message.source"
                  :index="1"
                  v-bind="message.source"
                  target="_blank"
                />
              </p>
            </div>
            <template v-if="message.stopped || message.source" #footer>
              <GhostLink
                v-if="message.source"
                :href="message.source.href"
                target="_blank"
              >
                <bdi>[1] {{ message.source.title }}</bdi>
              </GhostLink>
              <span v-else>Stopped</span>
            </template>
          </GhostChatMessage>
        </li>
      </ol>
    </div>
    <GhostVisuallyHidden role="status" aria-atomic="true">{{
      announcement
    }}</GhostVisuallyHidden>
    <GhostPromptComposer
      ref="composer"
      style="grid-template-columns: minmax(0, 1fr) auto"
      default-value="Check for errors since the rollout."
      :busy="!!current"
      @send="send"
      @stop="stop"
    >
      <!-- Keep the jump in the same Tab order, but give it the hint's
           space so it never covers the message being read. -->
      <div>
        <small
          v-show="following"
          :id="hint"
          style="
            color: var(--ghost-text-muted);
            font-size: var(--ghost-type-size-xs);
          "
          >Shift+Enter · New line</small
        >
        <GhostButton
          v-if="!following"
          size="sm"
          tone="neutral"
          variant="soft"
          @click="jump"
        >
          Jump to latest
        </GhostButton>
      </div>
      <GhostPromptComposerInput
        style="grid-area: 1 / 1 / 2 / -1"
        dir="auto"
        aria-label="Message"
        :aria-describedby="hint"
        placeholder="Ask about checkout-api"
        enterkeyhint="send"
      />
      <div>
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit />
      </div>
    </GhostPromptComposer>
  </section>
</template>

<style scoped>
section {
  container: tideline-assistant / inline-size;
}

/* Keep the draft and its controls still while approval opens above them. */
section > .ghost-scroll-area {
  /* Fit the question, its author, and the complete disclosure together. */
  block-size: 22.5rem;
}

@container tideline-assistant (inline-size < 28rem) {
  section > .ghost-scroll-area {
    block-size: 27rem;
  }
}

li {
  margin: 0;
}

@media (pointer: coarse) {
  li :deep(a.ghost-link) {
    min-block-size: var(--ghost-control-touch-min);
  }
}

form > div {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  grid-row: 2;
}

form > div:first-child :deep(button) {
  min-block-size: var(--ghost-control-touch-min);
  min-inline-size: var(--ghost-control-touch-min);
  white-space: normal;
}

@container tideline-assistant (inline-size < 18rem) {
  /* The initial question takes two lines here. Reserve both when it clears. */
  form :deep(.ghost-prompt-composer-input) {
    min-block-size: max(var(--ghost-control-touch-min), 4rem);
  }

  /* Keep all three touch targets on the same baseline in a narrow sidebar. */
  form :deep(:is(.ghost-prompt-composer-submit, .ghost-prompt-composer-stop)) {
    padding-inline: var(--ghost-space-inset-sm);
  }

  form > div:first-child :deep(button) {
    padding-inline: var(--ghost-space-inset-2xs);
  }
}

@container tideline-assistant (inline-size < 16rem) {
  /* Allow another line for the tool name and its wrapped input. */
  section > .ghost-scroll-area {
    block-size: 30rem;
  }
}

@container tideline-assistant (inline-size < 13rem) {
  /* At large text sizes the hint and the actions each need their own row. */
  form > div {
    flex-wrap: wrap;
    grid-column: 1 / -1;
    grid-row: auto;
    min-inline-size: 0;
  }

  form > div:has(> button[type='submit']) {
    justify-content: flex-end;
  }
}

@container tideline-assistant (inline-size < 11rem) {
  li :deep(.ghost-chat-message) {
    grid-template-areas: 'avatar' 'header' 'bubble' 'footer';
    grid-template-columns: minmax(0, 1fr);
  }

  li :deep(.ghost-tool-call > [data-part='trigger']) {
    grid-template-columns: minmax(0, 1fr) 1em;
  }

  li :deep(.ghost-tool-call > [data-part='trigger'] > [data-part='status']) {
    grid-area: 2 / 1 / 3 / -1;
  }
}
</style>
