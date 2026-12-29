<script lang="ts">
import type { GhostDiffHunk } from '@ghostvue/themes'

/** What happens to one run of changed lines. */
export interface HunkDecision {
  hunk: GhostDiffHunk
  accepted: boolean
}

/** Lines with their line endings. A lone `\r` ends a line, as in the diff. */
function linesOf(text: string): string[] {
  return text.match(/[^\r\n]*(?:\r\n|\n|\r)|[^\r\n]+$/g) ?? []
}

/**
 * The text after a review. Pass one decision for every hunk of the diff.
 *
 * Unchanged lines come from `before` with its line endings, or from `after`
 * with `useNewLineEndings`. Accepted lines come from `after`, rejected ones
 * from `before`. Accepting nothing gives `before`; accepting everything with
 * the new line endings gives `after`.
 */
export function applyReview(
  before: string,
  after: string,
  decisions: readonly HunkDecision[],
  useNewLineEndings = false,
): string {
  const old = linesOf(before)
  const next = linesOf(after)
  const result: string[] = []
  let x = 0
  let y = 0
  const keepUnchanged = (end: number) => {
    const count = end - x
    result.push(
      ...(useNewLineEndings ? next.slice(y, y + count) : old.slice(x, end)),
    )
    x += count
    y += count
  }
  for (const { hunk, accepted } of [...decisions].sort(
    (a, b) => a.hunk.index - b.hunk.index,
  )) {
    keepUnchanged(hunk.beforeStart - 1)
    result.push(
      ...(accepted
        ? next.slice(y, y + hunk.afterCount)
        : old.slice(x, x + hunk.beforeCount)),
    )
    x += hunk.beforeCount
    y += hunk.afterCount
  }
  keepUnchanged(old.length)

  // The last line of a text can lack a line ending. When a line follows it
  // now, it needs one, or the two would become one line.
  const ending = /\r\n|\n|\r/.exec(before + after)?.[0] ?? '\n'
  return result
    .map((line, index) =>
      index < result.length - 1 && !/[\r\n]$/.test(line) ? line + ending : line,
    )
    .join('')
}
</script>

<script setup lang="ts">
import { computed, ref, shallowReactive, useTemplateRef, watch } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostDiff,
  type GhostDiffExposed,
} from '@ghostvue/themes'

/*
 * Accept or reject each change of a file on its own. The texts stay as they are
 * until the review is submitted, so nothing moves under the reader and the
 * focus stays on the pressed button. Every change waits for the server by
 * itself.
 */
const proposed = {
  before: [
    'service: checkout-api',
    'region: us-east',
    'replicas: 2',
    'healthCheck: /health',
    'timeout: 30s',
    'rollback: manual',
    'owner: payments',
    'notify: none',
    '',
  ].join('\r\n'),
  after: [
    'service: checkout-api',
    'region: us-east',
    'replicas: 4',
    'healthCheck: /health',
    'timeout: 30s',
    'rollback: automatic',
    'rollbackWindow: 15m',
    'owner: payments',
    '',
  ].join('\n'),
}

const before = ref(proposed.before)
const after = ref(proposed.after)
const diff = useTemplateRef<GhostDiffExposed>('diff')

const decisions = shallowReactive(new Map<number, HunkDecision>())
const pending = shallowReactive(new Map<number, HunkDecision>())
const useNewLineEndings = ref(false)
const refuseNext = ref(false)
const status = ref('')
const isSubmitted = computed(() => before.value === after.value)

// With other texts, the same number can mean another change.
watch([before, after], () => {
  decisions.clear()
  pending.clear()
  useNewLineEndings.value = false
})

/** Names a change by its first line, and says which text the number is from. */
function nameOf(hunk: GhostDiffHunk): string {
  return hunk.afterCount > 0
    ? `new line ${String(hunk.afterStart)}`
    : `old line ${String(hunk.beforeStart)}`
}

/** Stands in for the request that stores one decision. `false`: refused. */
async function save(): Promise<boolean> {
  const refused = refuseNext.value
  refuseNext.value = false
  await new Promise((resolve) => setTimeout(resolve, 600))
  return !refused
}

async function decide(hunk: GhostDiffHunk, accepted: boolean): Promise<void> {
  if (pending.has(hunk.index)) return
  const decision = { hunk, accepted }
  pending.set(hunk.index, decision)
  // Without an answer, the decision can be made again too.
  const saved = await save().catch(() => false)
  // The review was submitted or the texts changed in the meantime.
  if (pending.get(hunk.index) !== decision) return
  pending.delete(hunk.index)
  if (saved) decisions.set(hunk.index, decision)
  status.value = saved
    ? `Change at ${nameOf(hunk)} ${accepted ? 'accepted' : 'rejected'}.`
    : `Change at ${nameOf(hunk)} was not saved. Try again.`
}

function isPressed(hunk: GhostDiffHunk, accepted: boolean): boolean {
  return decisions.get(hunk.index)?.accepted === accepted
}

function isPending(hunk: GhostDiffHunk, accepted: boolean): boolean {
  return pending.get(hunk.index)?.accepted === accepted
}

/** Whether the decisions cover every added and removed line. */
const isComplete = computed(() => {
  if (!diff.value || pending.size > 0) return false
  let { added, removed } = diff.value
  for (const { hunk } of decisions.values()) {
    added -= hunk.afterCount
    removed -= hunk.beforeCount
  }
  return added === 0 && removed === 0
})

const result = computed(() =>
  isComplete.value
    ? applyReview(
        before.value,
        after.value,
        [...decisions.values()],
        useNewLineEndings.value,
      )
    : undefined,
)

/*
 * A line whose ending is all that changed belongs to no hunk, so it is one
 * choice for the whole file. Accepting every change with the old line endings
 * gives `after`, unless line endings changed too.
 */
const lineEndingsDiffer = computed(
  () =>
    isComplete.value &&
    applyReview(
      before.value,
      after.value,
      [...decisions.values()].map(({ hunk }) => ({ hunk, accepted: true })),
    ) !== after.value,
)

function submit(): void {
  // Read once: the first assignment changes the texts that `result` reads.
  const reviewed = result.value
  if (reviewed === undefined) return
  before.value = reviewed
  after.value = reviewed
  status.value = 'Review submitted.'
}

function startAgain(): void {
  before.value = proposed.before
  after.value = proposed.after
  status.value = ''
}
</script>

<template>
  <div class="diff-review">
    <GhostDiff
      ref="diff"
      :before="before"
      :after="after"
      title="deploy.yml"
      :context-lines="Infinity"
    >
      <template #belowLine="{ hunk }">
        <div v-if="hunk" class="diff-review__actions">
          <GhostButton
            v-for="accepted in [true, false]"
            :key="String(accepted)"
            size="sm"
            :variant="isPressed(hunk, accepted) ? 'soft' : 'outline'"
            :aria-pressed="isPressed(hunk, accepted)"
            :aria-label="`${accepted ? 'Accept' : 'Reject'} change at ${nameOf(hunk)}`"
            :loading="isPending(hunk, accepted)"
            @click="decide(hunk, accepted)"
          >
            {{ accepted ? 'Accept' : 'Reject' }}
          </GhostButton>
        </div>
      </template>
    </GhostDiff>
    <label v-if="lineEndingsDiffer" class="diff-review__choice">
      <GhostCheckbox v-model="useNewLineEndings" />
      <span>Use the new line endings</span>
    </label>
    <div class="diff-review__actions">
      <!--
        One button for both, and aria-disabled instead of disabled, so it keeps
        the focus after a press.
      -->
      <GhostButton
        :aria-disabled="!isSubmitted && !isComplete ? 'true' : undefined"
        :data-state="!isSubmitted && !isComplete ? 'disabled' : undefined"
        @click="isSubmitted ? startAgain() : submit()"
      >
        {{ isSubmitted ? 'Start again' : 'Submit review' }}
      </GhostButton>
      <label class="diff-review__choice">
        <GhostCheckbox v-model="refuseNext" />
        <span>Refuse the next request</span>
      </label>
    </div>
    <p role="status" class="diff-review__status">{{ status }}</p>
  </div>
</template>

<style scoped>
.diff-review {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

.diff-review__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.diff-review__choice {
  align-items: center;
  display: inline-flex;
  gap: var(--ghost-space-gap-xs);
}

.diff-review__status {
  margin: 0;
  min-block-size: 1lh;
}
</style>
