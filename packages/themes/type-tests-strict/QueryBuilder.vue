<script setup lang="ts">
// The headless query builder as a consumer types it: a generic component
// inferred from `fields`, a typed template ref, the `value` slot narrowed by
// `fieldId` for a custom editor, and the `actions` slot.
import { useTemplateRef } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
} from '@ghostvue/vue'

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
] as const)
type Fields = typeof fields

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')

function onApply(event: GhostQueryApplyEvent<Fields>): void {
  const revision: number = event.revision
  void revision
}

function pickPerson(setValue: (value: string) => void, event: Event): void {
  if (event.target instanceof HTMLInputElement) setValue(event.target.value)
}
</script>

<template>
  <GhostQueryBuilder
    ref="builder"
    aria-label="Issue filter"
    :fields="fields"
    @apply="onApply"
  >
    <template #value="slot">
      <input
        v-if="slot.fieldId === 'assignee'"
        v-bind="slot.controlProps"
        :value="typeof slot.value === 'string' ? slot.value : ''"
        @input="pickPerson(slot.setValue, $event)"
      />
      <component :is="slot.DefaultEditor" v-else />
    </template>
    <template #actions="{ apply, dirty }">
      <button type="button" :disabled="!dirty" @click="apply()">Apply</button>
      <button type="button" @click="builder?.reset()">Reset</button>
    </template>
  </GhostQueryBuilder>
</template>
