<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostButton } from '@ghostvue/themes'

type RefreshResult = 'idle' | 'pending' | 'failed' | 'updated'

const result = ref<RefreshResult>('idle')
const attempts = ref(0)
let requestTimer: ReturnType<typeof setTimeout> | undefined

const messages: Record<RefreshResult, string> = {
  idle: 'Last checked 5 minutes ago.',
  pending: 'Checking 3 deployments…',
  failed: 'Could not reach the build server. Try again.',
  updated: 'All 3 deployments are healthy.',
}

/*
 * The application owns the request. `loading` only blocks activation while
 * it runs: the button stays focused and keeps its name, so a keyboard user
 * can retry from where they are once the failure clears the pending state.
 * The first attempt fails so the example shows that recovery path.
 */
function refresh(): void {
  attempts.value += 1
  const fails = attempts.value === 1
  result.value = 'pending'
  requestTimer = setTimeout(() => {
    result.value = fails ? 'failed' : 'updated'
  }, 900)
}

onBeforeUnmount(() => {
  clearTimeout(requestTimer)
})
</script>

<template>
  <div class="refresh-status-frame">
    <div class="refresh-status">
      <div class="refresh-status__summary">
        <span class="refresh-status__title">Production deployments</span>
        <!-- A polite region announces each outcome without moving focus. -->
        <span
          class="refresh-status__message"
          :data-result="result"
          role="status"
        >
          {{ messages[result] }}
        </span>
      </div>
      <GhostButton
        variant="outline"
        tone="neutral"
        :loading="result === 'pending'"
        @click="refresh"
      >
        Refresh status
      </GhostButton>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.refresh-status-frame {
  container: refresh-status-frame / inline-size;
}

.refresh-status {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.refresh-status__summary {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

.refresh-status__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.refresh-status__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

.refresh-status__message[data-result='failed'] {
  color: var(--ghost-text-danger);
}

@container refresh-status-frame (min-width: 30rem) {
  .refresh-status {
    align-items: center;
    grid-template-columns: minmax(0, 1fr) auto;
  }
}
</style>
