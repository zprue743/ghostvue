<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, useId, useTemplateRef } from 'vue'

import { GhostVisuallyHidden, useGhostScrollArea } from '@ghostvue/vue'
import {
  GhostAvatar,
  GhostButton,
  GhostChatMessage,
  GhostCheckbox,
  GhostInlineAlert,
  GhostReasoning,
  GhostTextarea,
  type GhostChatMessageStatus,
  type GhostTextareaExposed,
} from '@ghostvue/themes'

interface ChatMessage {
  id: number
  author: string
  mine: boolean
  status: GhostChatMessageStatus
  text: string
  /** Progress summaries, shown until the reply text starts. */
  steps: string[]
  at: string
  failed?: boolean
}

const ASSISTANT = 'Assistant'
const ME = 'You'

const REPLY =
  'Thanks for the details. I checked your workspace: the nightly export ' +
  'stopped after the storage key was rotated on Monday. Open Settings, then ' +
  'Integrations, and reconnect the storage bucket with the new key. The next ' +
  'export runs at 02:00 UTC and will include every report you missed this ' +
  'week. Reply here if the export still fails after that.'

const STEPS = ['Read the export log', 'Checked the storage settings']

/** Milliseconds between simulated progress summaries. */
const STEP_MS = 600

/** Milliseconds between simulated chunks of a streamed reply. */
const CHUNK_MS = 120

const headingId = useId()
const hintId = useId()

// One simulated clock for the saved history and new rows, whatever the local time.
const startedAt = Date.parse('2026-03-02T09:30:00Z')
let nextId = 1
const messages = ref<ChatMessage[]>([
  message(ASSISTANT, false, 'Hi! How can I help with your workspace today?'),
  message(ME, true, 'Our nightly report export did not arrive this morning.'),
  message(
    ASSISTANT,
    false,
    'Sorry about that. Which workspace is it, and when did the last export arrive?',
  ),
  message(
    ME,
    true,
    'The Northstar Studio workspace. The last one came on Sunday night.',
  ),
  message(
    ASSISTANT,
    false,
    'Thanks. Is anything else failing, or only the export?',
  ),
  message(ME, true, 'Only the export. Dashboards still load fine.'),
])

const draft = ref('')
const sending = ref(false)
// Binding the log directly keeps v-memo in the list's own render, including SSR.
const log = useTemplateRef<HTMLElement>('log')
const {
  rootProps,
  stuck: following,
  scrollToBottom,
} = useGhostScrollArea({ stickToBottom: true }, log)
const unread = ref(0)
const announcement = ref('')
const dropNextReply = ref(false)

const composer = useTemplateRef<GhostTextareaExposed>('composer')

const timers = new Set<ReturnType<typeof setTimeout>>()

function later(callback: () => void, delay: number): void {
  const timer = setTimeout(() => {
    timers.delete(timer)
    callback()
  }, delay)
  timers.add(timer)
}

onBeforeUnmount(() => {
  for (const timer of timers) clearTimeout(timer)
  timers.clear()
  clearTimeout(clearAnnouncement)
})

function message(
  author: string,
  mine: boolean,
  text: string,
  status: GhostChatMessageStatus = 'complete',
): ChatMessage {
  const id = nextId++
  return {
    id,
    author,
    mine,
    status,
    text,
    steps: [],
    at: new Date(startedAt + id * 60_000).toISOString(),
  }
}

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
})

function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

let clearAnnouncement: ReturnType<typeof setTimeout> | undefined

/**
 * One polite status region for the whole log. Each announcement is a fresh
 * change (clear, then write on a later tick), so two identical messages in a
 * row are both spoken, and it is cleared again so browse mode does not find
 * a stale copy after the log.
 */
function announce(text: string): void {
  announcement.value = ''
  clearTimeout(clearAnnouncement)
  clearAnnouncement = setTimeout(() => {
    announcement.value = text
    clearAnnouncement = setTimeout(() => {
      announcement.value = ''
    }, 5000)
  }, 100)
}

function preview(text: string): string {
  const words = text.split(/\s+/).slice(0, 6).join(' ')
  return `${words}…`
}

function send(): void {
  const text = draft.value.trim()
  if (!text || sending.value) return

  messages.value.push(message(ME, true, text))
  draft.value = ''
  sending.value = true
  // The user's own message is not announced; they just typed it.
  later(startReply, 600)
}

function startReply(): void {
  sending.value = false
  // Each stream holds its own reactive reply, even if a later one finishes first.
  const reply = reactive(message(ASSISTANT, false, '', 'typing'))
  messages.value.push(reply)
  announce(`${ASSISTANT} is replying`)

  const words = REPLY.split(' ')
  const drop = dropNextReply.value
  dropNextReply.value = false
  let index = 0

  const streamNext = (): void => {
    if (drop && index === 12) {
      reply.status = 'complete'
      reply.failed = true
      // Replaces this message's arrival announcement.
      announce('Reply failed')
      return
    }

    if (index >= words.length) {
      reply.status = 'complete'
      announce(`${ASSISTANT} replied: ${preview(reply.text)}`)
      if (!following.value) unread.value += 1
      return
    }

    reply.text =
      index === 0 ? (words[0] ?? '') : `${reply.text} ${words[index] ?? ''}`
    index += 1
    later(streamNext, CHUNK_MS)
  }

  const showStep = (step: number): void => {
    const text = STEPS[step]
    if (text === undefined) {
      streamNext()
      return
    }
    // The first summary ends typing: a typing message hides its content.
    reply.status = 'streaming'
    reply.steps.push(text)
    later(() => {
      showStep(step + 1)
    }, STEP_MS)
  }

  later(() => {
    showStep(0)
  }, 900)
}

function jumpToLatest(event: MouseEvent): void {
  const button = event.currentTarget
  // Keyboard activation moves focus to the composer before the button hides;
  // a click or tap leaves focus alone so no virtual keyboard opens.
  if (button instanceof HTMLElement && button.matches(':focus-visible')) {
    composer.value?.focus()
  }
  // An explicit jump resumes following.
  scrollToBottom()
  unread.value = 0
}
</script>

<template>
  <!-- Reserve room for Jump before the first scroll away from the end. -->
  <section
    class="chat"
    style="
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows:
        minmax(var(--ghost-control-touch-min), auto) minmax(0, 1fr)
        auto auto;
      gap: var(--ghost-space-gap-sm);
      block-size: 34.5rem;
      margin-inline: auto;
      max-inline-size: 40rem;
    "
    :aria-labelledby="headingId"
  >
    <h2
      :id="headingId"
      class="chat__title"
      style="
        align-self: center;
        border: 0;
        grid-area: 1 / 1;
        font-size: var(--ghost-type-size-lg);
        font-weight: var(--ghost-type-weight-semibold);
        line-height: var(--ghost-type-line-tight);
        margin: 0;
        padding: 0;
      "
    >
      Support chat
    </h2>
    <!-- Keep Jump after the log in Tab order, alongside the heading on screen. -->
    <div class="chat__log-frame" style="display: contents">
      <!-- Keep the region named even when the first disclosure takes over
           the tab stop. Changing its role can restyle the entire history. -->
      <!-- Reserve scrollbar space even when a lazy route has only loaded the chat recipes. -->
      <div
        ref="log"
        class="chat__log"
        data-themed
        v-bind="rootProps"
        style="
          border: var(--ghost-border-hairline-width) solid
            var(--ghost-border-default);
          border-radius: var(--ghost-radius-md);
          grid-area: 2 / 1 / 3 / -1;
          min-inline-size: 0;
          min-block-size: 0;
          box-sizing: border-box;
          overscroll-behavior: contain;
          padding-inline-end: var(--ghost-space-inset-scrollbar);
          scrollbar-color: var(--ghost-border-strong) transparent;
        "
        role="region"
        aria-label="Conversation"
      >
        <ol
          class="chat__messages"
          style="
            display: grid;
            gap: var(--ghost-space-gap-md);
            list-style: none;
            margin: 0;
          "
          role="list"
        >
          <!-- Rows are append-only. The slot tracks text and steps itself.
               Only these two fields change the row's props or slots. -->
          <li
            v-for="entry in messages"
            :key="entry.id"
            v-memo="[entry.status, entry.failed]"
          >
            <GhostChatMessage
              :side="entry.mine ? 'end' : 'start'"
              :status="entry.status"
              :typing-label="`${entry.author} is typing`"
            >
              <template #avatar>
                <GhostAvatar
                  :name="entry.author"
                  size="sm"
                  aria-hidden="true"
                />
              </template>
              <template #header>
                <span class="chat__author">{{ entry.author }}</span>
                <time :datetime="entry.at" dir="auto">{{
                  formatTime(entry.at)
                }}</time>
              </template>
              <GhostReasoning
                v-if="entry.steps.length"
                class="chat__reasoning"
                style="margin-block-end: var(--ghost-space-gap-xs)"
                :status="
                  entry.status === 'streaming' && !entry.text
                    ? 'streaming'
                    : 'complete'
                "
              >
                <ul
                  class="chat__steps"
                  style="list-style: none; margin: 0; padding: 0"
                >
                  <li v-for="step in entry.steps" :key="step">{{ step }}</li>
                </ul>
              </GhostReasoning>
              <span class="chat__text">{{ entry.text }}</span>
              <template v-if="entry.failed" #footer>
                <GhostInlineAlert tone="danger">
                  <template #message>
                    <bdi
                      >Reply interrupted. Ask again to get the full answer.</bdi
                    >
                  </template>
                </GhostInlineAlert>
              </template>
            </GhostChatMessage>
          </li>
        </ol>
      </div>
      <GhostButton
        v-if="!following"
        class="chat__jump"
        style="
          align-self: center;
          grid-area: 1 / 2;
          min-block-size: var(--ghost-control-touch-min);
          white-space: normal;
        "
        size="sm"
        variant="soft"
        tone="neutral"
        @click="jumpToLatest"
      >
        Jump to latest<template v-if="unread"> ({{ unread }} new)</template>
      </GhostButton>
    </div>
    <GhostVisuallyHidden role="status" aria-atomic="true">
      {{ announcement }}
    </GhostVisuallyHidden>
    <form
      class="chat__composer"
      style="
        align-items: end;
        grid-column: 1 / -1;
        display: grid;
        gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
        margin: 0;
      "
      @submit.prevent="send"
    >
      <GhostTextarea
        ref="composer"
        v-model="draft"
        class="chat__input"
        dir="auto"
        submit-on-enter
        auto-resize
        :rows="1"
        :max-rows="6"
        :readonly="sending"
        enterkeyhint="send"
        aria-label="Message"
        :aria-describedby="hintId"
      />
      <GhostButton type="submit" :loading="sending">Send</GhostButton>
      <p
        :id="hintId"
        class="chat__hint"
        style="
          margin: 0;
          color: var(--ghost-text-muted);
          font-size: var(--ghost-type-size-sm);
          grid-column: 1 / -1;
        "
      >
        Enter to send, Shift+Enter for a new line
      </p>
    </form>
    <label
      class="chat__option"
      style="
        align-items: center;
        display: inline-flex;
        grid-column: 1 / -1;
        font-size: var(--ghost-type-size-sm);
        gap: var(--ghost-space-gap-xs);
      "
    >
      <GhostCheckbox v-model="dropNextReply" size="sm" />
      Simulate a dropped connection on the next reply
    </label>
  </section>
</template>

<style scoped>
.chat {
  container: support-chat / inline-size;
}

.chat__messages {
  padding: var(--ghost-space-inset-sm);
}

.chat__composer {
  grid-template-columns: minmax(0, 1fr) auto;
}

/* A side-by-side avatar and a fixed Send column would each leave a
   one-letter text column at large magnification. */
@container support-chat (inline-size < 11rem) {
  .chat__messages {
    padding: var(--ghost-space-inset-2xs);
  }

  .chat__messages :deep(.ghost-chat-message) {
    grid-template-areas: 'avatar' 'header' 'bubble' 'footer';
    grid-template-columns: minmax(0, 1fr);
  }

  .chat__composer {
    grid-template-columns: minmax(0, 1fr);
  }

  .chat__option {
    flex-wrap: wrap;
    overflow-wrap: anywhere;
  }
}

li {
  margin: 0;
}

.chat__author {
  color: var(--ghost-surface-fg);
  font-weight: var(--ghost-type-weight-medium);
}

/* Resolve the reply and its caret as one paragraph. Isolating just the
   span can put the caret before the first word in an RTL conversation. */
.chat__log :deep(.ghost-chat-message > [data-part='bubble']) {
  unicode-bidi: plaintext;
}

.chat__text {
  white-space: pre-wrap;
}

/* The open summary already signals progress. Start the caret at the first
   word so it never sits on a blank line underneath that summary. */
.chat__log
  :deep(
    .ghost-chat-message[data-status='streaming']
      > [data-part='bubble']:has(> .chat__text:empty)::after
  ) {
  content: none;
}

@media (pointer: coarse) {
  .chat__input {
    font-size: max(1rem, var(--ghost-type-size-lg));
    min-block-size: var(--ghost-control-touch-min);
  }
}

@media (prefers-reduced-motion: reduce) {
  form :deep(.ghost-button) {
    transition: none;
  }
}
</style>
