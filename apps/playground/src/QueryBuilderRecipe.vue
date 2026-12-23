<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryBuilderExposed,
} from '@ghostvue/vue'

/*
 * Browser fixture for the opt-in query builder recipe
 * (tests/e2e/query-builder-recipe.spec.ts): the issue-triage fields of
 * examples/query-builder/issue-triage.vue with no consumer CSS on the
 * builder, so every visual comes from the recipe.
 *
 * The editable builder restores a filter with every state the recipe draws:
 * an OR group negated with NOT, a Title condition with no value (invalid
 * after Apply) and a condition on the retired Severity field. It applies
 * once on mount without moving focus, so the issues are shown. The second
 * builder shows the same filter read-only. `?disabled` disables the first.
 *
 * The `triage-filter` class only gives the cascade test a single-class
 * consumer selector to aim at.
 *
 * `?dates` adds a third builder with an `on` and a `between` Due date
 * condition, so the layout test can measure the date pickers' input and
 * calendar button. It is opt-in so the visual references stay unchanged.
 */

const props = defineProps<{ disabled?: boolean; dates?: boolean }>()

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
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'high', label: 'High' },
      { value: 'normal', label: 'Normal' },
      { value: 'low', label: 'Low' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate (days)', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  // Replaced by Priority. Kept so saved filters that use it can be repaired.
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)

const saved = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-status',
        field: 'status',
        operator: 'is',
        value: 'open',
      },
      {
        kind: 'group',
        id: 'g-exclude',
        combinator: 'or',
        not: true,
        children: [
          {
            kind: 'rule',
            id: 'r-priority',
            field: 'priority',
            operator: 'is',
            value: 'low',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: false,
          },
        ],
      },
      { kind: 'rule', id: 'r-title', field: 'title', operator: 'contains' },
      {
        kind: 'rule',
        id: 'r-severity',
        field: 'severity',
        operator: 'is',
        value: 'critical',
      },
    ],
  },
}

const dateFilter = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-dates',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-due-on',
        field: 'dueDate',
        operator: 'on',
        value: '2026-12-15',
      },
      {
        kind: 'rule',
        id: 'r-due-between',
        field: 'dueDate',
        operator: 'between',
        value: { start: '2026-12-01', end: '2026-12-31' },
      },
    ],
  },
}

const editable =
  useTemplateRef<GhostQueryBuilderExposed<typeof fields>>('editable')
const readonly =
  useTemplateRef<GhostQueryBuilderExposed<typeof fields>>('readonly')

onMounted(() => {
  // Shows every blocking issue next to its control without moving focus.
  editable.value?.apply({ focus: false })
  readonly.value?.apply({ focus: false })
})
</script>

<template>
  <div class="qb-recipe-page">
    <h1 id="qb-recipe-heading">Triage filter</h1>
    <GhostQueryBuilder
      ref="editable"
      class="triage-filter"
      aria-labelledby="qb-recipe-heading"
      :fields="fields"
      :default-expression="saved"
      :disabled="props.disabled"
    >
      <template #actions="{ apply }">
        <div>
          <GhostButton @click="apply()">Apply filter</GhostButton>
        </div>
      </template>
    </GhostQueryBuilder>
    <h2 id="qb-recipe-saved">Saved filter (read-only)</h2>
    <GhostQueryBuilder
      ref="readonly"
      class="saved-filter"
      aria-labelledby="qb-recipe-saved"
      :fields="fields"
      :default-expression="saved"
      readonly
    />
    <template v-if="props.dates">
      <h2 id="qb-recipe-dates">Due date filter</h2>
      <GhostQueryBuilder
        class="date-filter"
        aria-labelledby="qb-recipe-dates"
        :fields="fields"
        :default-expression="dateFilter"
      />
    </template>
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches the builders. */
.qb-recipe-page {
  display: grid;
  gap: 0.75rem;
  max-inline-size: 60rem;
  padding: 1rem;
}

h1,
h2 {
  font-size: 1.125rem;
  margin: 0;
}
</style>
