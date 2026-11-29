<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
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

const topics = [
  { value: 'releases', label: 'Releases' },
  { value: 'incidents', label: 'Incidents' },
  { value: 'billing', label: 'Billing' },
  { value: 'security', label: 'Security advisories' },
] as const

// Read at the last submit or reset; `null` before the first one.
const submitted = ref<string[] | null>(null)

function save(event: SubmitEvent): void {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  // One entry per selected value, in selection order; [] when empty.
  submitted.value = new FormData(form)
    .getAll('topics')
    .map((value) => (typeof value === 'string' ? value : value.name))
}

// Native reset restores `default-value`; clear what this form showed.
function onReset(): void {
  submitted.value = null
}
</script>

<template>
  <form class="topics" @submit.prevent="save" @reset="onReset">
    <GhostField>
      <GhostFieldLabel>Email me about</GhostFieldLabel>
      <GhostFieldDescription>
        Choose any number of topics. Clear them all to unsubscribe.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <GhostSelect
          name="topics"
          multiple
          :default-value="['releases', 'incidents']"
          placeholder="No topics"
        >
          <GhostSelectTrigger v-bind="field">
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent :offset="6">
            <GhostSelectOption
              v-for="topic in topics"
              :key="topic.value"
              :value="topic.value"
            >
              {{ topic.label }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>

    <div class="topics__actions">
      <GhostButton type="reset" variant="ghost" tone="neutral">
        Reset
      </GhostButton>
      <GhostButton type="submit">Save</GhostButton>
    </div>

    <p class="topics__result" role="status">
      <template v-if="submitted">
        <code>FormData.getAll('topics')</code>:
        <code>{{ JSON.stringify(submitted) }}</code>
      </template>
    </p>
  </form>
</template>

<style scoped>
.topics {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 24rem;
}

.topics__actions {
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.topics__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  min-block-size: 1lh;
  overflow-wrap: anywhere;
}

.topics__result code {
  background: none;
  border-radius: 0;
  color: var(--ghost-text-default);
  font: inherit;
  padding: 0;
}
</style>
