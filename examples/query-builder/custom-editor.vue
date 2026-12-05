<script setup lang="ts">
import { reactive, shallowRef, useTemplateRef } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryValueSlotPropsFor,
} from '@ghostvue/vue'

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
] as const)
type Fields = typeof fields

const people = ['ana', 'ben', 'cy']

const saved = {
  version: 1,
  root: {
    kind: 'group',
    id: 'root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-assignee',
        field: 'assignee',
        operator: 'equals',
        value: 'ben',
      },
    ],
  },
}

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const applied = shallowRef<GhostQueryApplyEvent<Fields> | null>(null)

/*
 * The person editor commits only a known person. Other text stays in the
 * input and is reported with setPending, so Apply cannot silently use the
 * previous value.
 */
/*
 * Uncommitted text per rule id. The input shows it rather than the draft
 * value, so a re-render (for example when a failed Apply shows the pending
 * issue) never replaces what the user is still typing. The entry lives only
 * as long as the input: the builder remounts editors on a field change,
 * restore, reset and clear, and unmounting drops the text.
 */
const typed = reactive(new Map<string, string>())

function personText(slot: GhostQueryValueSlotPropsFor<Fields, 'assignee'>) {
  return (
    typed.get(slot.rule.id) ??
    (typeof slot.value === 'string' ? slot.value : '')
  )
}

function onPersonInput(
  slot: GhostQueryValueSlotPropsFor<Fields, 'assignee'>,
  event: Event,
): void {
  if (!(event.target instanceof HTMLInputElement)) return
  const raw = event.target.value
  const text = raw.trim().toLowerCase()
  if (text === '') {
    typed.delete(slot.rule.id)
    slot.setPending(null)
    slot.setValue(undefined)
  } else if (people.includes(text)) {
    typed.delete(slot.rule.id)
    slot.setPending(null)
    slot.setValue(text)
  } else {
    typed.set(slot.rule.id, raw)
    slot.setPending(`Pick one of: ${people.join(', ')}.`)
  }
}
</script>

<template>
  <form class="qb-person-filter" @submit.prevent="builder?.apply()">
    <h2 id="qb-person-filter-heading">Assignment filter</h2>
    <GhostQueryBuilder
      ref="builder"
      aria-labelledby="qb-person-filter-heading"
      :fields="fields"
      :default-expression="saved"
      @apply="applied = $event"
    >
      <!-- One slot for every rule: a person picker for Assignee, the built-in editor otherwise. -->
      <template #value="slot">
        <span
          v-if="slot.fieldId === 'assignee'"
          class="qb-person-filter__picker"
        >
          <input
            v-bind="slot.controlProps"
            list="qb-person-filter-people"
            autocomplete="off"
            :value="personText(slot)"
            @input="onPersonInput(slot, $event)"
            @vue:unmounted="typed.delete(slot.rule.id)"
          />
          <datalist id="qb-person-filter-people">
            <option v-for="person in people" :key="person" :value="person" />
          </datalist>
        </span>
        <component :is="slot.DefaultEditor" v-else />
      </template>
      <template #actions>
        <button type="submit">Apply filter</button>
      </template>
    </GhostQueryBuilder>
    <p class="qb-person-filter__summary" data-testid="applied-summary">
      {{
        applied
          ? `Applied revision ${String(applied.revision)}: ${JSON.stringify(applied.expression.root.children)}`
          : 'Nothing applied yet.'
      }}
    </p>
  </form>
</template>

<style>
/* Minimal layout over the builder's data-part hooks; see the text filter example. */
.qb-person-filter {
  display: grid;
  gap: 0.75rem;
  /* minmax(0, …) lets long content wrap instead of widening the column. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

.qb-person-filter__summary {
  overflow-wrap: anywhere;
}

.qb-person-filter h2 {
  margin: 0;
}

.qb-person-filter [data-part='group'] {
  display: grid;
  gap: 0.5rem;
}

.qb-person-filter [data-part='group-header'],
.qb-person-filter [data-part='rule'],
.qb-person-filter [data-part='combinator'] > [role='radiogroup'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qb-person-filter [data-part='children'] {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-person-filter [data-part='connector'] {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
}

.qb-person-filter [data-part='issue'] {
  color: var(--ghost-feedback-danger-fg, #b3261e);
  margin: 0.25rem 0 0;
}

.qb-person-filter [data-part='rule'] [role='combobox'],
.qb-person-filter [data-part='rule'] input {
  box-sizing: border-box;
  font: inherit;
  inline-size: min(12rem, 100%);
  min-block-size: 2rem;
}

/* Grid and flex items may shrink below their content, so nothing overflows at phone width. */
.qb-person-filter [data-part='group'],
.qb-person-filter [data-part='children'] > li,
.qb-person-filter [data-part='rule'] > * {
  max-inline-size: 100%;
  min-inline-size: 0;
}

.ghost-query-builder-listbox {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  color: var(--ghost-surface-fg, CanvasText);
  padding: 0.25rem;
  z-index: 50;
}

.ghost-query-builder-listbox [role='option'] {
  padding: 0.25rem 0.5rem;
}

.ghost-query-builder-listbox [role='option']:focus {
  background-color: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}
</style>
