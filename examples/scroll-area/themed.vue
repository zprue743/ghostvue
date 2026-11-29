<script setup lang="ts">
import { GhostScrollArea } from '@ghostvue/themes'

const messages = [
  { from: 'Billing', subject: 'Invoice INV-2048 is ready' },
  { from: 'Ada Lovelace', subject: 'Review requested on the tokens PR' },
  { from: 'Status', subject: 'Scheduled maintenance on Saturday' },
  { from: 'Grace Hopper', subject: 'Release notes draft for v2.15' },
  { from: 'Security', subject: 'New sign-in from Berlin' },
  { from: 'Alan Turing', subject: 'Visual baselines updated' },
  { from: 'Support', subject: 'Ticket 3141 was resolved' },
  { from: 'Margaret Hamilton', subject: 'Canary rollback guard enabled' },
] as const
</script>

<template>
  <div class="scroll-area-themed-example">
    <!-- The layout owns the size: the themed recipe only adds containment,
         scrollbar clearance, and token-colored native scrollbars. -->
    <GhostScrollArea
      label="Inbox"
      class="scroll-area-themed-example__box"
      data-testid="scroll-area-themed"
    >
      <ul class="scroll-area-themed-example__list">
        <li
          v-for="message in messages"
          :key="message.subject"
          class="scroll-area-themed-example__message"
        >
          <span class="scroll-area-themed-example__from">
            {{ message.from }}
          </span>
          <span class="scroll-area-themed-example__subject">
            {{ message.subject }}
          </span>
        </li>
      </ul>
    </GhostScrollArea>
  </div>
</template>

<style scoped>
.scroll-area-themed-example {
  display: grid;
}

.scroll-area-themed-example__box {
  max-block-size: 8rem;
  max-inline-size: 20rem;
}

.scroll-area-themed-example__list {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.scroll-area-themed-example__message {
  display: grid;
}

.scroll-area-themed-example__from {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.scroll-area-themed-example__subject {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  line-height: var(--ghost-type-line-normal);
}
</style>
