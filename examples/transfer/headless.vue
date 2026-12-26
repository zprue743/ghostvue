<script setup lang="ts">
import { ref } from 'vue'

import { GhostTransfer } from '@ghostvue/vue'

const columns = ['Name', 'Status', 'Owner', 'Due date'].map((label) => ({
  value: label,
  label,
}))
const shown = ref(['Name'])
</script>

<template>
  <GhostTransfer
    v-model="shown"
    class="columns"
    :items="columns"
    source-label="Hidden columns"
    target-label="Shown columns"
    aria-label="Table columns"
  />
</template>

<style scoped>
.columns {
  display: grid;
  gap: 1rem;
}

.columns :deep([data-part='heading']) {
  font-weight: 600;
  margin-inline-end: 0.5rem;
}

.columns :deep([role='listbox']) {
  border: 1px solid currentColor;
  min-block-size: 3rem;
  padding: 0.25rem;
}

.columns :deep([role='option']) {
  padding: 0.25rem 0.5rem;
}

.columns :deep([role='option'][aria-selected='true'])::before {
  content: '\2713\00a0' / '';
}
</style>
