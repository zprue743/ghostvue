<script setup lang="ts">
import { ref } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
} from '../src'

import { markUsed } from './mark-used'

// Fields are inferred from the `fields` prop, so the `value` slot and the
// `apply` payload narrow by field without explicit type arguments.
const fields = defineQueryFields([
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [{ value: 'high', label: 'High' }],
  },
] as const)

const builder = ref<GhostQueryBuilderExposed<typeof fields> | null>(null)

function onApply(event: GhostQueryApplyEvent<typeof fields>): void {
  markUsed(event.revision)
}

function picked(value: string): string {
  return value
}
markUsed(builder, picked)
</script>

<template>
  <form @submit.prevent="builder?.apply()">
    <GhostQueryBuilder
      ref="builder"
      :fields="fields"
      aria-label="Issue filter"
      :max-depth="2"
      @apply="onApply"
    >
      <template #value="slot">
        <input
          v-if="slot.fieldId === 'assignee'"
          v-bind="slot.controlProps"
          :value="typeof slot.value === 'string' ? slot.value : ''"
          @input="
            slot.setValue(picked(($event.target as HTMLInputElement).value))
          "
        />
        <component :is="slot.DefaultEditor" v-else />
      </template>
      <template #actions="{ dirty, revision }">
        <button type="submit">Apply filter {{ dirty }} {{ revision }}</button>
      </template>
      <template #empty>No conditions.</template>
    </GhostQueryBuilder>
  </form>
</template>
