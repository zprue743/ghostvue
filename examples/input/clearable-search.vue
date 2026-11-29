<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  type GhostInputExposed,
} from '@ghostvue/themes'

// Deterministic local data; a real app would query its own source.
const reports = [
  'Q3 revenue forecast',
  'Churn by region',
  'Forecast accuracy, trailing twelve months',
  'Seat expansion by plan',
] as const

const query = ref('')
const readonly = ref(false)
const disabled = ref(false)
const submitted = ref('')
const group = useTemplateRef<HTMLElement>('group')
const input = useTemplateRef<GhostInputExposed>('input')

// Clearing is an edit, so the button exists only while the field is editable.
const canClear = computed(
  () => query.value !== '' && !disabled.value && !readonly.value,
)

const matches = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return needle === ''
    ? reports
    : reports.filter((report) => report.toLowerCase().includes(needle))
})

function clear(): void {
  query.value = ''
  // Focus before the button unmounts so focus never falls to <body>.
  input.value?.focus()
}

/*
 * The button can also disappear while it holds focus, for example when the
 * field becomes read-only. It is the group's only other focusable part, so
 * move focus to the input before the render removes it.
 */
watch(
  canClear,
  (next) => {
    const active = document.activeElement
    if (
      !next &&
      active !== input.value?.element &&
      group.value?.contains(active)
    )
      input.value?.focus()
  },
  { flush: 'pre' },
)

function search(event: SubmitEvent): void {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  submitted.value =
    Array.from(
      new FormData(event.currentTarget),
      ([name, value]) =>
        `${name}=${typeof value === 'string' ? value : value.name}`,
    ).join(', ') || 'No search fields submitted.'
}
</script>

<template>
  <div class="report-search">
    <form
      role="search"
      aria-label="Reports"
      class="report-search__form"
      @submit.prevent="search"
      @reset="submitted = ''"
    >
      <GhostField :disabled>
        <GhostFieldLabel>Search reports</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <span ref="group" class="report-search__group">
            <svg
              class="report-search__icon"
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 16 16"
              width="16"
              height="16"
            >
              <circle
                cx="7"
                cy="7"
                r="4.5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path
                d="m10.5 10.5 3.5 3.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
              />
            </svg>
            <GhostInput
              ref="input"
              v-bind="field"
              v-model="query"
              type="search"
              name="q"
              placeholder="Forecast"
              :readonly
              block
            />
            <GhostButton
              v-if="canClear"
              variant="ghost"
              tone="neutral"
              icon-only
              aria-label="Clear search"
              @click="clear"
            >
              <span data-part="icon" aria-hidden="true">×</span>
            </GhostButton>
          </span>
        </GhostFieldControl>
      </GhostField>
      <div class="report-search__actions">
        <GhostButton type="submit">Search</GhostButton>
        <GhostButton type="reset" variant="ghost" tone="neutral">
          Reset
        </GhostButton>
      </div>
    </form>
    <p class="report-search__meta" role="status">
      {{ matches.length }} of {{ reports.length }} reports
    </p>
    <ul class="report-search__results" aria-label="Matching reports">
      <li v-for="report in matches" :key="report">{{ report }}</li>
    </ul>
    <output aria-label="Submitted entries" class="report-search__meta">
      {{ submitted }}
    </output>
    <details class="report-search__settings">
      <summary>Example settings</summary>
      <label><input v-model="readonly" type="checkbox" /> Read-only</label>
      <label><input v-model="disabled" type="checkbox" /> Disabled</label>
    </details>
  </div>
</template>

<style scoped>
.report-search {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 28rem;
  min-inline-size: 0;
}

.report-search__form {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

/*
 * Grid tracks size the direct child without selecting the themed input's
 * scope span. The end track keeps the icon-only button's size so the input
 * does not resize as the button appears.
 */
.report-search__group {
  align-items: center;
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: auto minmax(0, 1fr) var(--ghost-control-size-md-min);
}

.report-search__icon {
  color: var(--ghost-text-muted);
}

/* One clear affordance: hide the UA cancel button inside this group only. */
.report-search__group :deep(.ghost-input::-webkit-search-cancel-button) {
  display: none;
}

.report-search__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.report-search__meta {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
  overflow-wrap: anywhere;
}

/* Owns list spacing so docs prose rules do not decide it. */
.report-search__results {
  color: var(--ghost-text-default);
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
  line-height: var(--ghost-type-line-snug);
  list-style: none;
  margin: 0;
  overflow-wrap: anywhere;
  padding: 0;
}

.report-search__settings label {
  align-items: baseline;
  display: flex;
  gap: var(--ghost-space-gap-xs);
}
</style>
