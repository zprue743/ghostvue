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
  <div class="cited-custom" style="max-inline-size: 36rem">
    <p dir="auto" style="margin: 0">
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
    <p
      dir="auto"
      style="
        font-size: var(--ghost-type-size-sm);
        margin: var(--ghost-space-gap-md) 0 0;
      "
    >
      Source 1:
      <GhostLink :href="source.href">{{ source.title }}</GhostLink>
    </p>
  </div>
</template>

<style scoped>
@media (pointer: coarse) {
  p :deep(a.ghost-link) {
    max-inline-size: 100%;
    min-block-size: var(--ghost-control-touch-min);
    overflow-wrap: anywhere;
  }
}
</style>
