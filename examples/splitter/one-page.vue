<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSplitter,
  GhostSplitterHandle,
  GhostSplitterPanel,
  GhostTextarea,
} from '@ghostvue/themes'

const size = ref(45)
const isNarrow = shallowRef(false)
let query: MediaQueryList | undefined

function update(): void {
  isNarrow.value = query?.matches ?? false
}

onMounted(() => {
  query = window.matchMedia('(max-width: 40rem)')
  query.addEventListener('change', update)
  update()
})

onBeforeUnmount(() => {
  query?.removeEventListener('change', update)
})

const reply = ref('')

const messages = [
  {
    from: 'Priya Natarajan',
    text: 'Since this morning about one in ten requests to checkout-api fails. This is from our log:',
    log: '2026-11-03T09:40:12Z eu-west POST /v2/payments 504 upstream timeout after 3000 ms',
  },
  {
    from: 'Tideline support',
    text: 'Thank you, the log helps. The timeout in eu-west was too short, and we raised it to 8 seconds.',
  },
  {
    from: 'Priya Natarajan',
    text: 'That fixed it. Will the failed requests be on our next invoice?',
  },
]
</script>

<template>
  <GhostSplitter
    v-model:size="size"
    class="ticket"
    :unsplit="isNarrow"
    min="220px"
    secondary-min="240px"
  >
    <GhostSplitterPanel side="start" class="ticket__panel">
      <p class="ticket__title">Failed payments in eu-west</p>
      <ul class="ticket__messages">
        <li v-for="message in messages" :key="message.text">
          <strong>{{ message.from }}</strong>
          <p>{{ message.text }}</p>
          <!-- Long lines need a scroll area of their own in both layouts. -->
          <pre
            v-if="message.log"
            dir="ltr"
            role="region"
            aria-label="Log from Priya Natarajan"
            tabindex="0"
            >{{ message.log }}</pre>
        </li>
      </ul>
    </GhostSplitterPanel>
    <GhostSplitterHandle aria-label="Messages width" />
    <GhostSplitterPanel side="end" class="ticket__panel">
      <GhostField>
        <GhostFieldLabel>Reply</GhostFieldLabel>
        <GhostFieldDescription>
          Sent to the customer by email.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostTextarea v-bind="field" v-model="reply" :rows="6" />
        </GhostFieldControl>
      </GhostField>
    </GhostSplitterPanel>
  </GhostSplitter>
</template>

<style scoped>
.ticket {
  border: 1px solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-lg);
  max-inline-size: 48rem;
}

/* Only two panels side by side need a height to scroll in. */
.ticket:not([data-unsplit]) {
  block-size: 18rem;
  overflow: hidden;
}

.ticket__panel {
  padding: var(--ghost-space-inset-md);
}

.ticket[data-unsplit] .ticket__panel[data-side='end'] {
  border-block-start: 1px solid var(--ghost-border-default);
}

.ticket__title {
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0 0 var(--ghost-space-stack-sm);
}

.ticket__messages {
  display: grid;
  gap: var(--ghost-space-stack-md);
  /* Without the 0, the long line would make the column as wide as itself. */
  grid-template-columns: minmax(0, 1fr);
  list-style: none;
  margin: 0;
  padding: 0;
}

.ticket__messages p {
  color: var(--ghost-text-muted);
  line-height: var(--ghost-type-line-normal);
  margin: 0;
}

.ticket__messages pre {
  background: var(--ghost-surface-muted-bg);
  border-radius: var(--ghost-radius-md);
  font-family: var(--ghost-type-family-mono);
  font-size: var(--ghost-type-size-sm);
  margin: var(--ghost-space-stack-sm) 0 0;
  overflow-x: auto;
  padding: var(--ghost-space-inset-sm);
}

.ticket__messages pre:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}
</style>
