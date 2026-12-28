<script setup lang="ts">
import { reactive, shallowRef, useTemplateRef } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryField,
} from '@ghostvue/vue'

/*
 * Browser fixture for GhostQueryBuilder (docs/components/query-builder-spec.md,
 * "Test plan"): every field type, nested and negated groups, and a saved
 * filter with a retired field. The keyboard walkthrough runs on
 * examples/query-builder/text-filter; this page adds restore, reset, clear
 * and schema changes through `window.__ghostQueryBuilder`, so e2e can run
 * one while focus stays inside the builder, plus a right-to-left builder.
 *
 * It mounts only on `?query-builder`, so the default playground page and its
 * visual baselines are unchanged. `?query-builder=actions` adds plain buttons
 * in the `item-actions` slot, for tests/e2e/query-builder-item-actions.spec.ts.
 */

const mode =
  typeof window === 'undefined'
    ? null
    : new URLSearchParams(window.location.search).get('query-builder')
const show = mode !== null
const showActions = mode === 'actions'

const baseFields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)

// A reactive copy so a schema change can replace one entry in place.
const fields = reactive<GhostQueryField[]>([...baseFields])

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
        id: 'g-urgent',
        combinator: 'or',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-title',
            field: 'title',
            operator: 'contains',
            value: 'crash',
          },
          {
            kind: 'rule',
            id: 'r-sev',
            field: 'severity',
            operator: 'is',
            value: 'critical',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
        ],
      },
      {
        kind: 'group',
        id: 'g-hide',
        combinator: 'or',
        not: true,
        children: [
          {
            kind: 'rule',
            id: 'r-due',
            field: 'dueDate',
            operator: 'between',
            value: { start: '2026-12-01', end: '2026-12-15' },
          },
          {
            kind: 'rule',
            id: 'r-estimate',
            field: 'estimate',
            operator: 'equals',
            value: 0,
          },
        ],
      },
    ],
  },
}

const valid = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-title',
        field: 'title',
        operator: 'contains',
        value: 'crash',
      },
    ],
  },
}

const builder =
  useTemplateRef<GhostQueryBuilderExposed<readonly GhostQueryField[]>>(
    'builder',
  )
const lastApply = shallowRef<GhostQueryApplyEvent<
  readonly GhostQueryField[]
> | null>(null)

const hooks = {
  restoreSaved() {
    return builder.value?.restore(saved)
  },
  restoreValid() {
    return builder.value?.restore(valid, { apply: true })
  },
  reset() {
    builder.value?.reset()
  },
  clear() {
    builder.value?.clear()
  },
  retireTitle() {
    fields[0] = { id: 'title', label: 'Title', type: 'text', retired: true }
  },
}

declare global {
  interface Window {
    __ghostQueryBuilder?: typeof hooks
  }
}

if (show) window.__ghostQueryBuilder = hooks
</script>

<template>
  <section
    v-if="show"
    class="qb-reference"
    aria-labelledby="qb-reference-title"
  >
    <h2 id="qb-reference-title">Query builder</h2>
    <form @submit.prevent="builder?.apply()">
      <h3 id="qb-reference-heading">Issue filter</h3>
      <GhostQueryBuilder
        ref="builder"
        aria-labelledby="qb-reference-heading"
        :fields="fields"
        :default-expression="saved"
        @apply="lastApply = $event"
      >
        <template v-if="showActions" #item-actions="item">
          <button
            type="button"
            :aria-label="`Duplicate ${item.name}`"
            @click="item.duplicate()"
          >
            Duplicate
          </button>
          <button
            type="button"
            :aria-label="`Move up ${item.name}`"
            :disabled="!item.canMoveUp"
            @click="item.move(-1)"
          >
            Up
          </button>
          <button
            type="button"
            :aria-label="`Move down ${item.name}`"
            :disabled="!item.canMoveDown"
            @click="item.move(1)"
          >
            Down
          </button>
          <button
            v-for="group in item.groups"
            :key="group.id"
            type="button"
            :aria-label="`Move ${item.name} to ${group.name}`"
            @click="item.moveTo(group.id)"
          >
            To {{ group.name }}
          </button>
        </template>
        <template #actions="{ dirty, revision, appliedIssues }">
          <p>
            <button type="submit">Apply filter</button>
            <span data-testid="qb-state"
              >revision {{ revision }}, {{ dirty ? 'dirty' : 'clean' }},
              {{ appliedIssues.length }} stale</span
            >
          </p>
        </template>
      </GhostQueryBuilder>
    </form>
    <p data-testid="qb-last-apply">
      {{
        lastApply ? `applied revision ${String(lastApply.revision)}` : 'none'
      }}
    </p>

    <div dir="rtl">
      <h3 id="qb-reference-rtl">Right-to-left filter</h3>
      <GhostQueryBuilder
        aria-labelledby="qb-reference-rtl"
        :fields="baseFields"
        :default-expression="valid"
      />
    </div>

    <h3 id="qb-reference-readonly">Read-only filter</h3>
    <GhostQueryBuilder
      aria-labelledby="qb-reference-readonly"
      :fields="baseFields"
      :default-expression="saved"
      readonly
    />
  </section>
</template>

<style scoped>
.qb-reference :deep([data-part='group-header']),
.qb-reference :deep([data-part='rule']) {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qb-reference :deep([data-part='children']) {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding-inline-start: 1rem;
}
</style>
