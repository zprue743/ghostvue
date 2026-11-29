<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostBadge,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const labelOptions = [
  { value: 'bug', label: 'Bug' },
  { value: 'docs', label: 'Documentation' },
  { value: 'a11y', label: 'Accessibility' },
  { value: 'perf', label: 'Performance' },
  { value: 'triage', label: 'Needs triage' },
] as const

const labelNames = Object.fromEntries(
  labelOptions.map((option) => [option.value, option.label]),
) as Record<string, string>

const issueLabels = ref<string[]>(['bug', 'a11y'])
const summaryLabels = ref<string[]>(['docs', 'perf', 'triage'])
</script>

<template>
  <div class="multi-labels">
    <GhostField>
      <GhostFieldLabel>Issue labels</GhostFieldLabel>
      <GhostFieldDescription>
        Space or Enter toggles an option and keeps the list open.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSelect v-model="issueLabels" multiple placeholder="Add labels">
          <GhostSelectTrigger v-bind="field">
            <GhostSelectValue />
            <svg
              class="multi-labels__chevron"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </GhostSelectTrigger>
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
      </GhostFieldControl>
    </GhostField>

    <GhostField>
      <GhostFieldLabel>Custom summary slot</GhostFieldLabel>
      <GhostFieldDescription>
        Scoped slot props expose selected values and labels in selection order.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSelect
          v-model="summaryLabels"
          multiple
          placeholder="Pick categories"
        >
          <GhostSelectTrigger v-bind="field">
            <GhostSelectValue>
              <template #default="{ values, labels }">
                {{
                  values.length === 1
                    ? labels[0]
                    : `${String(values.length)} labels selected`
                }}
              </template>
            </GhostSelectValue>
            <svg
              class="multi-labels__chevron"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </GhostSelectTrigger>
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
      </GhostFieldControl>
    </GhostField>

    <div
      v-if="summaryLabels.length > 0"
      class="multi-labels__selected"
      aria-label="Selected categories"
    >
      <GhostBadge v-for="value in summaryLabels" :key="value" tone="neutral">
        {{ labelNames[value] ?? value }}
      </GhostBadge>
    </div>
  </div>
</template>

<style scoped>
.multi-labels {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 28rem;
}

.multi-labels__chevron {
  block-size: 1em;
  fill: none;
  inline-size: 1em;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.5;
}

.multi-labels__selected {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}
</style>
