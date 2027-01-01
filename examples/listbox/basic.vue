<script setup lang="ts">
import { ref } from 'vue'

import { GhostListbox, GhostListboxOption } from '@ghostvue/vue'

const regions = [
  { value: 'us-east', label: 'US East' },
  { value: 'us-west', label: 'US West' },
  { value: 'eu-central', label: 'EU Central' },
  { value: 'ap-south', label: 'Asia Pacific South' },
]

const region = ref<string | undefined>('us-east')
</script>

<template>
  <div class="listbox-basic-demo">
    <GhostListbox
      v-model="region"
      class="listbox-basic-demo__list"
      aria-label="Deploy region"
    >
      <GhostListboxOption
        v-for="item in regions"
        :key="item.value"
        :value="item.value"
        class="listbox-basic-demo__option"
      >
        {{ item.label }}
      </GhostListboxOption>
    </GhostListbox>
    <p class="listbox-basic-demo__summary">Deploying to {{ region }}</p>
  </div>
</template>

<style scoped>
.listbox-basic-demo {
  display: grid;
  gap: 0.5rem;
  max-inline-size: 16rem;
}

.listbox-basic-demo__list {
  border: 1px solid var(--ghost-border-default, CanvasText);
  border-radius: 0.5rem;
  padding: 0.25rem;
}

.listbox-basic-demo__option {
  border-radius: 0.25rem;
  cursor: default;
  padding: 0.375rem 0.5rem;
}

.listbox-basic-demo__option[aria-selected='true'] {
  background: var(--ghost-surface-muted-bg, Highlight);
  font-weight: 600;
}

.listbox-basic-demo__option:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: -2px;
}

.listbox-basic-demo__summary {
  margin: 0;
}

@media (forced-colors: active) {
  .listbox-basic-demo__option[aria-selected='true'] {
    background: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
