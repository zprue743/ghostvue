<script setup lang="ts">
import { ref } from 'vue'

import { GhostCheckbox } from '@ghostvue/vue'

const accepted = ref(false)
</script>

<template>
  <label>
    <GhostCheckbox v-model="accepted" name="tos" />
    Accept terms
  </label>
</template>

<style scoped>
/* Bare state styles keyed on the parts' data hooks; copy and restyle. */
label {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

[data-part='root'] {
  accent-color: var(--ghost-action-primary-bg, Highlight);
}

/* The label follows the box through its data-state hook. */
label:has(> [data-state='checked']) {
  font-weight: 600;
}

label:has(> :disabled) {
  opacity: 0.5;
}
</style>
