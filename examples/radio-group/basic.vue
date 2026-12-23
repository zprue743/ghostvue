<script setup lang="ts">
import { ref } from 'vue'

import { GhostRadioGroup, GhostRadioGroupItem } from '@ghostvue/vue'

const plan = ref('starter')
</script>

<template>
  <GhostRadioGroup v-model="plan" name="plan">
    <label>
      <GhostRadioGroupItem value="starter" />
      Starter
    </label>
    <label>
      <GhostRadioGroupItem value="pro" />
      Pro
    </label>
    <label>
      <GhostRadioGroupItem value="enterprise" />
      Enterprise
    </label>
  </GhostRadioGroup>
  <p>Selected plan: {{ plan }}</p>
</template>

<style scoped>
/* Bare state styles keyed on the parts' data hooks; copy and restyle. */
label {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}

[data-part='item'] {
  accent-color: var(--ghost-action-primary-bg, Highlight);
}

/* The label follows its radio through the item's data-state hook. */
label:has(> [data-state='checked']) {
  font-weight: 600;
}

label:has(> :disabled) {
  opacity: 0.5;
}
</style>
