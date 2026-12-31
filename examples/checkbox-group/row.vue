<script setup lang="ts">
import { ref } from 'vue'

import { GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/themes'

const options = [
  { value: 'open', label: 'Open' },
  { value: 'review', label: 'In review' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'merged', label: 'Merged' },
  { value: 'closed', label: 'Closed' },
] as const

const shown = ref<string[]>(['open', 'review'])
</script>

<template>
  <div class="filter">
    <GhostCheckboxGroup v-model="shown" class="filter__row">
      <legend>Show requests</legend>
      <label
        v-for="option in options"
        :key="option.value"
        class="filter__option"
      >
        <GhostCheckbox :value="option.value" />
        {{ option.label }}
      </label>
    </GhostCheckboxGroup>
  </div>
</template>

<style scoped>
/*
 * The theme's column has no specificity, so one class is enough. The themed
 * group puts `class` on its inner fieldset, so reach it with :deep().
 */
.filter :deep(.filter__row) {
  column-gap: calc(var(--ghost-space-gap-lg) + var(--ghost-space-gap-md));
  flex-flow: row wrap;
}

.filter__option {
  align-items: center;
  color: var(--ghost-text-default);
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  line-height: var(--ghost-type-line-snug);
}
</style>
