<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const statuses = [
  { value: 'any', label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'paid', label: 'Paid' },
  { value: 'past-due', label: 'Past due' },
] as const

const status = ref('any')
const search = ref('')
</script>

<template>
  <!--
    size="sm" on GhostSelectTrigger matches the small input and button in the
    filter bar. The open list keeps its usual option size.
  -->
  <div class="filter-bar">
    <GhostInput
      v-model="search"
      size="sm"
      type="search"
      aria-label="Search customers"
      placeholder="Search customers"
    />
    <GhostSelect v-model="status">
      <GhostSelectTrigger size="sm" aria-label="Status">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption
          v-for="option in statuses"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <GhostButton size="sm" variant="ghost" tone="neutral">Clear</GhostButton>
  </div>
</template>

<style scoped>
.filter-bar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}
</style>
