<script setup lang="ts">
import { ref } from 'vue'

import { GhostButton, GhostCitation, GhostLink } from '@ghostvue/themes'

const source = {
  index: 1,
  href: 'https://example.org/battery-study',
  title: 'Battery life after 1,000 charge cycles',
}
const saved = ref(false)
</script>

<template>
  <div class="cited-custom">
    <p dir="auto">
      The cells kept 87% of their capacity after 1,000 charges
      <GhostCitation v-bind="source">
        <template #preview="{ title, host }">
          <strong>{{ title }}</strong>
          <span dir="auto">{{ host }}, published <time>2025-11-04</time></span>
          <GhostButton
            size="sm"
            variant="outline"
            tone="neutral"
            :aria-pressed="saved"
            @click="saved = !saved"
          >
            Save for later
          </GhostButton>
        </template> </GhostCitation
      >.
    </p>
    <p dir="auto">
      Source 1:
      <GhostLink :href="source.href">{{ source.title }}</GhostLink>
    </p>
  </div>
</template>

<style scoped>
.cited-custom {
  max-inline-size: 36rem;
}

.cited-custom > p {
  margin: 0;
}

.cited-custom > p + p {
  font-size: var(--ghost-type-size-sm);
  margin-block-start: var(--ghost-space-gap-md);
}

/* On touch screens the source below the answer replaces the preview. */
@media (pointer: coarse) {
  .cited-custom > p + p :deep(a.ghost-link) {
    max-inline-size: 100%;
    min-block-size: var(--ghost-control-touch-min);
    overflow-wrap: anywhere;
  }
}
</style>
