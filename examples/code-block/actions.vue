<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCodeBlock,
  type GhostCodeBlockCopySettledEvent,
} from '@ghostvue/themes'

/*
 * `copyable` is false, so the header holds only the app's own controls: a
 * link to an online playground and an icon-only Copy button. The button
 * calls the slot's `copy` directly from its click handler (no `await`
 * first), so the write stays inside the user gesture, and it still gets the
 * block's status announcement and failure fallback. Its name starts with
 * "Copy" so voice control users can say "click Copy".
 *
 * `copySettled` lets the app add its own feedback; here it records when the
 * sample was last copied.
 */
const code = `import { ref } from 'vue'

export function useCounter(start = 0) {
  const count = ref(start)
  const increment = () => {
    count.value += 1
  }
  return { count, increment }
}
`

const lastResult = ref('Not copied yet')

function onCopySettled(event: GhostCodeBlockCopySettledEvent): void {
  lastResult.value = event.ok
    ? `Copied ${String(event.text.length)} characters`
    : 'Copy failed; the code is selected'
}
</script>

<template>
  <div class="actions-sample">
    <GhostCodeBlock
      :code="code"
      title="useCounter.ts"
      language="ts"
      :copyable="false"
      @copy-settled="onCopySettled"
    >
      <template #actions="{ copy, state }">
        <a class="actions-sample__link" href="https://play.vuejs.org/">
          Open in playground
        </a>
        <GhostButton
          icon-only
          size="sm"
          variant="ghost"
          aria-label="Copy useCounter.ts"
          @click="copy"
        >
          <svg
            data-part="icon"
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="16"
            height="16"
          >
            <path
              v-if="state === 'copied'"
              d="M3.5 8.5l3 3 6-7"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <g
              v-else
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-width="1.5"
            >
              <rect x="5" y="5" width="8" height="9" rx="1.5" />
              <path d="M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6" />
            </g>
          </svg>
        </GhostButton>
      </template>
    </GhostCodeBlock>
    <p class="actions-sample__result">{{ lastResult }}</p>
  </div>
</template>

<style scoped>
.actions-sample {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.actions-sample__link {
  border-radius: var(--ghost-radius-sm);
  color: var(--ghost-text-primary);
  font-size: var(--ghost-type-size-sm);
  text-underline-offset: 0.2em;
}

.actions-sample__link:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

.actions-sample__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
