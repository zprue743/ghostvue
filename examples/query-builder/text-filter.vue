<script setup lang="ts">
import { shallowRef, useTemplateRef } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
} from '@ghostvue/vue'

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'assignee', label: 'Assignee', type: 'text' },
  { id: 'reporter', label: 'Reporter', type: 'text' },
] as const)

// Title contains "crash" AND (Assignee is missing OR Reporter equals "ana").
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
        id: 'r-title',
        field: 'title',
        operator: 'contains',
        value: 'crash',
      },
      {
        kind: 'group',
        id: 'g-owner',
        combinator: 'or',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-assignee',
            field: 'assignee',
            operator: 'isMissing',
          },
          {
            kind: 'rule',
            id: 'r-reporter',
            field: 'reporter',
            operator: 'equals',
            value: 'ana',
          },
        ],
      },
    ],
  },
}

const builder =
  useTemplateRef<GhostQueryBuilderExposed<typeof fields>>('builder')
const applied = shallowRef<GhostQueryApplyEvent<typeof fields> | null>(null)

function onApply(event: GhostQueryApplyEvent<typeof fields>): void {
  applied.value = event
}
</script>

<template>
  <!-- Enter in a text value submits the form, which applies the filter. -->
  <form class="qb-text-filter" @submit.prevent="builder?.apply()">
    <h2 id="qb-text-filter-heading">Issue filter</h2>
    <GhostQueryBuilder
      ref="builder"
      aria-labelledby="qb-text-filter-heading"
      :fields="fields"
      :default-expression="saved"
      @apply="onApply"
    >
      <template #actions="{ reset, dirty }">
        <div class="qb-text-filter__actions">
          <button type="submit">Apply filter</button>
          <!--
            aria-disabled, not disabled: a disabled button would lose keyboard
            focus when it is pressed. Without edits, it changes nothing.
          -->
          <button
            type="button"
            :aria-disabled="dirty ? undefined : 'true'"
            @click="dirty && reset()"
          >
            Reset
          </button>
        </div>
      </template>
    </GhostQueryBuilder>
    <section aria-labelledby="qb-text-filter-applied">
      <h3 id="qb-text-filter-applied">
        Applied filter (revision {{ applied?.revision ?? 0 }})
      </h3>
      <pre data-testid="applied-expression">{{
        applied
          ? JSON.stringify(applied.expression, null, 2)
          : 'Nothing applied yet.'
      }}</pre>
    </section>
  </form>
</template>

<style>
/*
 * Headless GhostQueryBuilder ships structure and behavior only, so this
 * sample brings minimal layout CSS: indentation for nested groups and
 * conditions that wrap at narrow widths. It targets the builder's documented
 * data-part hooks with child combinators, because the nested primitives
 * (selects, radios) have parts of their own.
 */
.qb-text-filter {
  display: grid;
  gap: 0.75rem;
  /* minmax(0, …) lets long content wrap instead of widening the column. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

.qb-text-filter h2,
.qb-text-filter h3 {
  margin: 0;
}

.qb-text-filter [data-part='group'] {
  display: grid;
  gap: 0.5rem;
}

.qb-text-filter [data-part='group'][data-depth='2'],
.qb-text-filter [data-part='group'][data-depth='3'] {
  border-inline-start: 2px solid var(--ghost-border-default, GrayText);
  padding-inline-start: 0.75rem;
}

.qb-text-filter [data-part='group-header'],
.qb-text-filter [data-part='rule'],
.qb-text-filter [data-part='combinator'] > [role='radiogroup'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qb-text-filter [data-part='children'] {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-text-filter [data-part='connector'] {
  color: var(--ghost-text-muted, GrayText);
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
}

.qb-text-filter [data-part='issue'] {
  color: var(--ghost-text-danger, #b3261e);
  margin: 0.25rem 0 0;
}

.qb-text-filter [data-part='rule'] [role='combobox'],
.qb-text-filter [data-part='rule'] input {
  box-sizing: border-box;
  font: inherit;
  inline-size: min(12rem, 100%);
  min-block-size: 2rem;
}

/* Grid and flex items may shrink below their content, so nothing overflows at phone width. */
.qb-text-filter [data-part='group'],
.qb-text-filter [data-part='children'] > li,
.qb-text-filter [data-part='rule'] > * {
  max-inline-size: 100%;
  min-inline-size: 0;
}

.qb-text-filter__actions {
  display: flex;
  gap: 0.5rem;
}

.qb-text-filter pre {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

/* The Field and Operator popups are portaled to <body>. */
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
.qb-text-filter__actions [aria-disabled='true'] {
  /* As large as the browser's own button. */
  padding: 2px 7px;
  border: 1px solid GrayText;
  border-radius: 3px;
  background: transparent;
  color: GrayText;
}
</style>
