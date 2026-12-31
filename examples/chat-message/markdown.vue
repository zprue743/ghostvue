<script lang="ts">
/*
 * A small reader for the Markdown in this example: paragraphs, `-` lists,
 * inline code, links and fenced code. Your app uses a Markdown library here.
 * Take its tokens, not its HTML, so that a fence becomes a GhostCodeBlock and
 * everything else is written as text.
 */
export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; language: string; code: string; closed: boolean }

export interface InlinePart {
  type: 'text' | 'code' | 'link'
  text: string
  href?: string
}

/** A last line that is only a list mark, or that may become a fence. */
const UNDECIDED_LINE = /^(?:[-*] ?|`{1,2}|`{3,}[^`]*)$/

/**
 * Leaves out an unfinished last line until it is clear what it is. Without
 * this, the marks of a fence show up as text or as code for a moment. Use it
 * only while the reply streams: at the end, the line is what it is.
 */
export function withoutUndecidedLine(source: string): string {
  const start = source.lastIndexOf('\n') + 1
  return UNDECIDED_LINE.test(source.slice(start))
    ? source.slice(0, start)
    : source
}

/** Reads all text so far, so it does not matter where a chunk ends. */
export function readBlocks(source: string): Block[] {
  const blocks: Block[] = []
  const lines = source.split('\n')
  let openFence = ''
  let startsBlock = true

  for (const [index, line] of lines.entries()) {
    const block = blocks.at(-1)

    if (openFence && block?.type === 'code') {
      const fence = /^(`{3,})\s*$/.exec(line)?.[1] ?? ''
      if (fence.length >= openFence.length) {
        block.closed = true
        openFence = ''
        startsBlock = true
      } else {
        // The code keeps every character, the last line break included.
        block.code += index < lines.length - 1 ? `${line}\n` : line
      }
      continue
    }

    const [, fence, language = ''] =
      /^(`{3,})\s*([^`\s]*)[^`]*$/.exec(line) ?? []
    const item = /^[-*] +(.*)$/.exec(line)?.[1]
    if (fence) {
      openFence = fence
      blocks.push({ type: 'code', language, code: '', closed: false })
    } else if (item !== undefined) {
      if (block?.type === 'list') block.items.push(item)
      else blocks.push({ type: 'list', items: [item] })
      startsBlock = true
    } else if (!line.trim()) {
      startsBlock = true
    } else if (block?.type === 'paragraph' && !startsBlock) {
      block.text += `\n${line}`
    } else {
      blocks.push({ type: 'paragraph', text: line })
      startsBlock = false
    }
  }
  return blocks
}

/** Only web addresses become links. `javascript:` and the rest stay text. */
export function readInline(source: string): InlinePart[] {
  const parts: InlinePart[] = []
  let end = 0
  for (const match of source.matchAll(
    /`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
  )) {
    const [all, code, label = '', href = ''] = match
    if (match.index > end) {
      parts.push({ type: 'text', text: source.slice(end, match.index) })
    }
    parts.push(
      code === undefined
        ? { type: 'link', text: label, href }
        : { type: 'code', text: code },
    )
    end = match.index + all.length
  }
  if (end < source.length) parts.push({ type: 'text', text: source.slice(end) })
  return parts
}
</script>

<script setup lang="ts">
import { computed, h, onBeforeUnmount, ref, type VNodeChild } from 'vue'

import { GhostVisuallyHidden } from '@ghostvue/vue'
import {
  GhostButton,
  GhostChatMessage,
  GhostCodeBlock,
  type GhostChatMessageStatus,
} from '@ghostvue/themes'

// `\u003c` is `<`. A closing tag in the text would end this script block.
const REPLY = `Give the status its own place on the page. The [Status API](https://docs.tideline.example/status) has the fields.

\`\`\`html
<p id="status" role="status"></p>
<script type="module" src="/status.js">\u003c/script>
\`\`\`

Then fill it in \`status.js\`:

\`\`\`js
const response = await fetch('/api/projects/checkout-api/status')
const { release, region } = await response.json()

document.querySelector('#status').textContent =
  \`\${release} is live in \${region}\`
\`\`\`

- Use \`textContent\`. With \`innerHTML\`, a release named <img src="x" onerror="alert('hi')"> would run.
- Load the status again after a rollback.
`

interface Reply {
  id: number
  text: string
  status: GhostChatMessageStatus
  stopped: boolean
}

const reply = ref<Reply | null>({
  id: 1,
  text: REPLY,
  status: 'complete',
  stopped: false,
})
const replying = computed(
  () => reply.value !== null && reply.value.status !== 'complete',
)
const announcement = ref('')

const blocks = computed(() => {
  if (!reply.value) return []
  const { status, text } = reply.value
  return readBlocks(status === 'streaming' ? withoutUndecidedLine(text) : text)
})

/** Vue writes the parts as text, so markup in a reply never becomes HTML. */
function InlineText({ source }: { source: string }): VNodeChild {
  return readInline(source).map(({ type, text, href }) => {
    if (type === 'link') return h('a', { href }, text)
    return type === 'code' ? h('code', text) : text
  })
}
InlineText.props = { source: { type: String, required: true } }

/** Stands in for a streamed response. With these sizes a chunk ends inside each fence. */
async function* fetchReply(): AsyncGenerator<string> {
  const sizes = [14, 4, 9, 10, 8]
  const delays = [40, 120, 20, 90]
  await new Promise((resolve) => setTimeout(resolve, 600))
  for (let start = 0, index = 0; start < REPLY.length; index++) {
    const size = sizes[index % sizes.length] ?? 1
    const delay = delays[index % delays.length] ?? 0
    await new Promise((resolve) => setTimeout(resolve, delay))
    yield REPLY.slice(start, start + size)
    start += size
  }
}

/** One controller per reply, so a late chunk never reaches the next reply. */
let controller = new AbortController()

async function ask(): Promise<void> {
  if (replying.value) return
  const { signal } = (controller = new AbortController())
  const id = (reply.value?.id ?? 0) + 1
  reply.value = { id, text: '', status: 'typing', stopped: false }
  announcement.value = 'Assistant is replying'

  // A real app passes `signal` to `fetch` as well.
  for await (const chunk of fetchReply()) {
    if (signal.aborted) return
    reply.value.status = 'streaming'
    reply.value.text += chunk
  }
  if (signal.aborted) return
  reply.value.status = 'complete'
  announcement.value = 'Assistant replied'
}

function stop(): void {
  if (!reply.value || !replying.value) return
  controller.abort()
  if (reply.value.status === 'typing') {
    // Nothing has arrived, so there is nothing to keep.
    reply.value = null
  } else {
    reply.value.status = 'complete'
    reply.value.stopped = true
  }
  announcement.value = 'Reply stopped'
}

onBeforeUnmount(() => {
  controller.abort()
})
</script>

<template>
  <section
    class="chat-markdown"
    style="
      display: grid;
      gap: var(--ghost-space-gap-md);
      max-inline-size: 40rem;
    "
    aria-label="Status page chat"
  >
    <ol
      class="chat-markdown__log"
      style="
        display: grid;
        gap: var(--ghost-space-gap-md);
        list-style: none;
        margin: 0;
        padding: 0;
      "
      role="list"
    >
      <li>
        <GhostChatMessage side="end">
          <template #header>You</template>
          <bdi>How do I show which release is live?</bdi>
        </GhostChatMessage>
      </li>
      <li v-if="reply" :key="reply.id">
        <GhostChatMessage
          :status="reply.status"
          typing-label="Assistant is typing"
        >
          <template #header>Assistant</template>
          <!-- Blocks are only added at the end, so the position is the key. -->
          <div class="ghost-prose chat-markdown__reply">
            <template v-for="(block, index) in blocks" :key="index">
              <GhostCodeBlock
                v-if="block.type === 'code'"
                :code="block.code"
                :language="block.language"
                :copyable="block.closed || !replying"
              />
              <ul v-else-if="block.type === 'list'" dir="auto">
                <li v-for="(item, position) in block.items" :key="position">
                  <InlineText :source="item" />
                </li>
              </ul>
              <p v-else dir="auto"><InlineText :source="block.text" /></p>
            </template>
          </div>
          <template v-if="reply.stopped" #footer>Stopped</template>
        </GhostChatMessage>
      </li>
    </ol>
    <GhostVisuallyHidden role="status">{{ announcement }}</GhostVisuallyHidden>
    <div
      class="chat-markdown__actions"
      style="display: flex; gap: var(--ghost-space-gap-sm)"
    >
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="replying ? 'true' : undefined"
        @click="ask"
      >
        Ask again
      </GhostButton>
      <GhostButton
        size="sm"
        variant="outline"
        :aria-disabled="replying ? undefined : 'true'"
        @click="stop"
      >
        Stop
      </GhostButton>
    </div>
  </section>
</template>

<style scoped>
section > ol > li {
  margin: 0;
  min-inline-size: 0;
}

/* Long code scrolls in its block and long words wrap. */
.chat-markdown__reply {
  min-inline-size: 0;
  overflow-wrap: anywhere;
}

/* As tall as Copy, so the code stays in place when that button appears. */
.chat-markdown__reply :deep([data-part='language']) {
  line-height: var(--ghost-control-size-sm-min);
}

@media (prefers-reduced-motion: reduce) {
  .chat-markdown__actions :deep(.ghost-button),
  .chat-markdown__actions :deep(.ghost-button::after) {
    transition: none;
  }
}
</style>
