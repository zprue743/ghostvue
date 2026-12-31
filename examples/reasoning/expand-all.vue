<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostReasoning } from '@ghostvue/themes'

const replies = ref([
  {
    id: 'invoice',
    seconds: 4,
    open: false,
    steps: ['Opened invoice INV-2041', 'Checked the tax rate for Austria'],
    text: 'The invoice uses the correct rate of 20%.',
  },
  {
    id: 'refund',
    seconds: 9,
    open: false,
    steps: [
      'Looked up the refund policy',
      'Matched the order date with the 30-day window',
    ],
    text: 'The order can still be refunded until Friday.',
  },
])

const allOpen = computed(() => replies.value.every((reply) => reply.open))

function toggleAll(): void {
  const open = !allOpen.value
  for (const reply of replies.value) reply.open = open
}
</script>

<template>
  <div class="reasoning-history">
    <GhostButton size="sm" variant="outline" tone="neutral" @click="toggleAll">
      {{ allOpen ? 'Collapse all' : 'Expand all' }}
    </GhostButton>
    <article v-for="reply in replies" :key="reply.id">
      <GhostReasoning v-model:open="reply.open">
        <template #label>Worked for {{ reply.seconds }} seconds</template>
        <ul class="reasoning-history__steps">
          <li v-for="step in reply.steps" :key="step">{{ step }}</li>
        </ul>
      </GhostReasoning>
      <p class="reasoning-history__text">
        <bdi>{{ reply.text }}</bdi>
      </p>
    </article>
  </div>
</template>

<style scoped>
.reasoning-history {
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
  max-inline-size: 36rem;
}

.reasoning-history__steps {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  list-style: none;
  margin: 0;
  padding: 0;
}

.reasoning-history__steps > li,
.reasoning-history__text {
  margin: 0;
}

.reasoning-history__text {
  margin-block-start: var(--ghost-space-gap-xs);
}
</style>
