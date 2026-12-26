<script setup lang="ts">
import { computed, nextTick, reactive, ref, useId } from 'vue'

import {
  GhostButton,
  GhostDiff,
  GhostTextarea,
  type GhostDiffLine,
} from '@ghostvue/themes'

/*
 * Comments below the lines they are about. The app owns the threads; the
 * `belowLine` slot gives them a place.
 *
 * A thread keeps the side and the number of its line. A replaced line can then
 * have one thread on the old and one on the new text, and showing more lines
 * moves neither.
 */
const before = `export const limits = {
  requestsPerMinute: 600,
  burst: 50,
  timeoutMs: 30_000,
}

export function retryAfter(attempt: number): number {
  return attempt * 1000
}
`
const after = `export const limits = {
  requestsPerMinute: 1200,
  burst: 50,
  timeoutMs: 30_000,
}

export function retryAfter(attempt: number): number {
  return Math.min(2 ** attempt * 250, 30_000)
}
`

/** Such as `before:2`, for line 2 of the old text. */
type LineKey = `${'before' | 'after'}:${string}`

interface Comment {
  author: string
  text: string
}

const threads = reactive(
  new Map<LineKey, Comment[]>([
    [
      'before:2',
      [{ author: 'Priya Natarajan', text: 'Was 600 ever reached?' }],
    ],
    [
      'after:2',
      [
        { author: 'Tom Whitfield', text: 'Can the database take 1200?' },
        { author: 'Priya Natarajan', text: 'Yes, load tested on staging.' },
      ],
    ],
  ]),
)

function keyOf(line: GhostDiffLine): LineKey {
  return line.afterLine === null
    ? `before:${String(line.beforeLine)}`
    : `after:${String(line.afterLine)}`
}

function nameOf(line: GhostDiffLine): string {
  return line.afterLine === null
    ? `old line ${String(line.beforeLine)}`
    : `new line ${String(line.afterLine)}`
}

// A thread can be on a line that is far from any change, so every line shows
// while there are threads.
const contextLines = computed(() => (threads.size > 0 ? Infinity : 3))

const writingAt = ref<LineKey>()
const draft = ref('')
const id = useId()

const buttonId = (key: LineKey) => `${id}-comment-${key}`

async function write(key: LineKey): Promise<void> {
  writingAt.value = key
  draft.value = ''
  await nextTick()
  document.getElementById(`${id}-text`)?.focus()
}

/** Closes the form. Its button comes back, and takes the focus. */
async function close(key: LineKey): Promise<void> {
  writingAt.value = undefined
  await nextTick()
  document.getElementById(buttonId(key))?.focus()
}

function submit(key: LineKey): void {
  const text = draft.value.trim()
  if (!text) return
  threads.set(key, [...(threads.get(key) ?? []), { author: 'You', text }])
  void close(key)
}
</script>

<template>
  <GhostDiff
    :before="before"
    :after="after"
    title="src/limits.ts"
    :context-lines="contextLines"
  >
    <template #belowLine="{ line, hunk }">
      <!-- Without this condition every line would get a row. -->
      <div v-if="hunk || threads.has(keyOf(line))" class="diff-comments">
        <ul
          v-if="threads.has(keyOf(line))"
          class="diff-comments__thread"
          :aria-label="`Comments on ${nameOf(line)}`"
        >
          <li v-for="(comment, index) in threads.get(keyOf(line))" :key="index">
            <strong>{{ comment.author }}</strong>
            <p>{{ comment.text }}</p>
          </li>
        </ul>
        <template v-if="hunk">
          <form
            v-if="writingAt === keyOf(line)"
            class="diff-comments__form"
            @submit.prevent="submit(keyOf(line))"
            @keydown.esc.stop="close(keyOf(line))"
          >
            <label :for="`${id}-text`">Comment on {{ nameOf(line) }}</label>
            <GhostTextarea :id="`${id}-text`" v-model="draft" :rows="2" />
            <div class="diff-comments__actions">
              <GhostButton size="sm" type="submit">Add comment</GhostButton>
              <GhostButton
                size="sm"
                variant="ghost"
                @click="close(keyOf(line))"
              >
                Cancel
              </GhostButton>
            </div>
          </form>
          <GhostButton
            v-else
            :id="buttonId(keyOf(line))"
            size="sm"
            variant="outline"
            :aria-label="`Comment on ${nameOf(line)}`"
            @click="write(keyOf(line))"
          >
            Comment
          </GhostButton>
        </template>
      </div>
    </template>
  </GhostDiff>
</template>

<style scoped>
.diff-comments {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.diff-comments__thread {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.diff-comments__thread p {
  margin: 0;
}

.diff-comments__form {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  inline-size: 100%;
  max-inline-size: 32rem;
}

.diff-comments__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}
</style>
