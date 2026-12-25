<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
} from '@ghostvue/themes'

const pageSize = ref('25')
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostCombobox v-model="pageSize">
      <div class="field">
        <GhostComboboxInput
          aria-label="Rows per page"
          placeholder="Rows per page"
        />
        <GhostComboboxTrigger aria-label="Show row counts">
          <svg class="field__icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </GhostComboboxTrigger>
      </div>
      <GhostComboboxContent :offset="6">
        <GhostComboboxOption value="10" text-value="10 rows">
          10 rows
        </GhostComboboxOption>
        <GhostComboboxOption value="25" text-value="25 rows">
          25 rows
        </GhostComboboxOption>
        <GhostComboboxOption value="50" text-value="50 rows">
          50 rows
        </GhostComboboxOption>
      </GhostComboboxContent>
    </GhostCombobox>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  gap: var(--ghost-space-gap-xs);
}

.field__icon {
  block-size: 1em;
  fill: none;
  inline-size: 1em;
  stroke: currentColor;
  stroke-width: 1.5;
}
</style>
