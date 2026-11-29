<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const labelOptions = [
  { value: 'bug', label: 'Bug' },
  { value: 'docs', label: 'Docs' },
  { value: 'triage', label: 'Needs triage' },
  { value: 'perf', label: 'Performance' },
  { value: 'a11y', label: 'Accessibility' },
] as const

// `multiple` makes the model a `string[]` kept in selection order. Every
// change emits a new array, so this ref is replaced, never mutated.
const labels = ref<string[]>(['bug'])
</script>

<template>
  <div class="labels">
    <span id="issue-labels-label" class="labels__label">Labels</span>
    <GhostSelect v-model="labels" multiple placeholder="Add labels">
      <GhostSelectTrigger aria-labelledby="issue-labels-label">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <!-- Enter, Space, or a click toggles an option; the list stays open. -->
      <GhostSelectContent :offset="6">
        <GhostSelectOption
          v-for="option in labelOptions"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <p class="labels__model">
      Model: <code>{{ JSON.stringify(labels) }}</code>
    </p>
  </div>
</template>

<style scoped>
/* A zero track minimum lets a long value list truncate in the trigger. */
.labels {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 18rem;
}

.labels__label {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.labels__model {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}

.labels__model code {
  background: none;
  border-radius: 0;
  color: var(--ghost-text-default);
  font: inherit;
  padding: 0;
}
</style>
