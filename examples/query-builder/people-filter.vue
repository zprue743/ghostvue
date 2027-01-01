<script setup lang="ts">
import { computed, reactive, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostCheckbox,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxInput,
  GhostComboboxOption,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  matchQueryExpression,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryChoiceOption,
  type GhostQueryValueSlotPropsFor,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css'

/*
 * The company has too many people to load at once. `partialOptions` lets the
 * Assignee field start with none: ids are valid before their names are known,
 * and "is any of" works as it does on any choice field.
 */

/** The people whose names the page knows so far. */
const known = shallowRef<readonly GhostQueryChoiceOption[]>([])

const fields = computed(() =>
  defineQueryFields([
    {
      id: 'status',
      label: 'Status',
      type: 'choice',
      options: [
        { value: 'open', label: 'Open' },
        { value: 'closed', label: 'Closed' },
      ],
      operators: ['is', 'isNot'],
    },
    {
      id: 'assignee',
      label: 'Assignee',
      type: 'choice',
      partialOptions: true,
      options: known.value,
      operators: ['isAnyOf', 'isNoneOf', 'isMissing'],
    },
  ]),
)
type Fields = (typeof fields)['value']
type PeopleSlot = GhostQueryValueSlotPropsFor<Fields, 'assignee'>

/** Adds names. The draft and the applied filter hold ids, so both stay as they are. */
function remember(people: readonly GhostQueryChoiceOption[]) {
  const added = people.filter(
    ({ value }) => !known.value.some((person) => person.value === value),
  )
  if (added.length > 0) known.value = [...known.value, ...added]
}

function nameOf(id: string): string {
  return known.value.find((person) => person.value === id)?.label ?? id
}

/* ---------------------------------------------------------------------------
 * The app's own requests. This stand-in answers from a list after a delay.
 * ------------------------------------------------------------------------- */

const directory: readonly GhostQueryChoiceOption[] = [
  { value: 'u-104', label: 'Maya Chen' },
  { value: 'u-118', label: 'Marcus Reed' },
  { value: 'u-131', label: 'Marta Silva' },
  { value: 'u-207', label: 'Priya Raman' },
  { value: 'u-215', label: 'Jonas Weber' },
  { value: 'u-233', label: 'Amara Osei' },
]
const failNext = ref(false)

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

/** One letter matches more people and answers later than a longer search. */
async function searchPeople(query: string) {
  const fails = failNext.value
  failNext.value = false
  await wait(query.length === 1 ? 900 : 300)
  if (fails) throw new Error('The people service did not answer.')
  return directory.filter(({ label }) => label.toLowerCase().includes(query))
}

async function loadPeople(ids: readonly string[]) {
  await wait(900)
  return directory.filter(({ value }) => ids.includes(value))
}

/* ---------------------------------------------------------------------------
 * One search per open editor, by rule id.
 * ------------------------------------------------------------------------- */

interface Search {
  request: number
  state: 'idle' | 'loading' | 'done' | 'failed'
  results: readonly GhostQueryChoiceOption[]
}
const searches = reactive(new Map<string, Search>())
// Counts for all editors: a new editor of the same rule must not reuse a number.
let lastRequest = 0

const resultsOf = (slot: PeopleSlot) =>
  searches.get(slot.rule.id)?.results ?? []

function emptyText(slot: PeopleSlot): string {
  switch (searches.get(slot.rule.id)?.state) {
    case 'done':
      return 'No one matches that name.'
    case 'failed':
      return 'People could not be loaded. Change the search to try again.'
    default:
      return 'Type a name to search.'
  }
}

async function onSearch(slot: PeopleSlot, { query }: { query: string }) {
  const request = ++lastRequest
  const typed = query.trim().toLowerCase()
  const id = slot.rule.id
  const previous = searches.get(id)?.results ?? []
  // Apply must not use the people chosen before while a name is half typed.
  slot.setPending(
    typed === '' ? null : 'Choose people from the list or clear the search.',
  )
  if (typed === '') {
    searches.set(id, { request, state: 'idle', results: [] })
    return
  }
  searches.set(id, { request, state: 'loading', results: previous })
  // An answer counts only while its request is the latest one.
  const finish = (state: Search['state'], results: Search['results']) => {
    if (searches.get(id)?.request !== request) return
    searches.set(id, { request, state, results })
  }
  try {
    finish('done', await searchPeople(typed))
  } catch {
    finish('failed', [])
  }
}

function chosen(slot: PeopleSlot): string[] {
  return Array.isArray(slot.value)
    ? slot.value.filter((id): id is string => typeof id === 'string')
    : []
}

function onPick(slot: PeopleSlot, value: string | string[] | undefined) {
  const ids = Array.isArray(value) ? value : []
  remember(resultsOf(slot).filter((person) => ids.includes(person.value)))
  slot.setPending(null)
  slot.setValue(ids)
}

function drop(slot: PeopleSlot, id: string) {
  slot.setValue(chosen(slot).filter((other) => other !== id))
  // The button goes away with its person.
  document.getElementById(slot.controlProps.id)?.focus()
}

/* ---------------------------------------------------------------------------
 * The filter
 * ------------------------------------------------------------------------- */

const savedFilter = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-saved',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-people',
        field: 'assignee',
        operator: 'isAnyOf',
        value: ['u-207', 'u-215'],
      },
    ],
  },
}

const startFilter = {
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
    ],
  },
}

const issues = [
  { key: 'WEB-41', title: 'Menu covers the logo', assignee: 'u-207' },
  { key: 'WEB-42', title: 'Search ignores accents', assignee: 'u-118' },
  { key: 'WEB-43', title: 'Invoice opens twice', assignee: 'u-215' },
  { key: 'WEB-44', title: 'Broken link in the footer', assignee: null },
].map((issue) => ({ ...issue, status: 'open' }))

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const matches = shallowRef<readonly { key: string; title: string }[]>(issues)

function onApply({ expression }: GhostQueryApplyEvent<Fields>) {
  matches.value = issues.filter((issue) =>
    matchQueryExpression(expression, issue),
  )
}

const summary = computed(() => {
  const count = matches.value.length
  return count === 1 ? '1 issue matches.' : `${String(count)} issues match.`
})

/** The saved ids apply at once. Their names follow when they have loaded. */
async function openSaved() {
  builder.value?.restore(savedFilter, { apply: true })
  remember(await loadPeople(['u-207', 'u-215']))
}
</script>

<template>
  <div class="qb-loaded ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-loaded-heading">
      <template #header>
        <h2 id="qb-loaded-heading" class="qb-loaded__title">Website issues</h2>
      </template>
      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-loaded-heading"
          :fields="fields"
          :default-expression="startFilter"
          apply-default
          @apply="onApply"
        >
          <template #value="slot">
            <div v-if="slot.fieldId === 'assignee'" class="qb-loaded__people">
              <GhostCombobox
                multiple
                :model-value="chosen(slot)"
                :loading="searches.get(slot.rule.id)?.state === 'loading'"
                :disabled="slot.controlProps.disabled"
                :invalid="slot.controlProps['aria-invalid'] === 'true'"
                :messages="{ empty: emptyText(slot) }"
                @search="onSearch(slot, $event)"
                @update:model-value="onPick(slot, $event)"
              >
                <GhostComboboxInput
                  :id="slot.controlProps.id"
                  :aria-labelledby="slot.controlProps['aria-labelledby']"
                  :aria-describedby="slot.controlProps['aria-describedby']"
                  placeholder="Search people"
                  spellcheck="false"
                  @vue:unmounted="searches.delete(slot.rule.id)"
                />
                <GhostComboboxContent>
                  <GhostComboboxOption
                    v-for="person in resultsOf(slot)"
                    :key="person.value"
                    :value="person.value"
                    :text-value="person.label"
                  >
                    {{ person.label }}
                  </GhostComboboxOption>
                  <GhostComboboxEmpty>{{ emptyText(slot) }}</GhostComboboxEmpty>
                </GhostComboboxContent>
              </GhostCombobox>
              <ul
                v-if="chosen(slot).length > 0"
                class="qb-loaded__chosen"
                aria-label="Chosen people"
              >
                <li v-for="id in chosen(slot)" :key="id">
                  <GhostButton
                    size="sm"
                    variant="soft"
                    tone="neutral"
                    :disabled="slot.controlProps.disabled"
                    :aria-label="`Remove ${nameOf(id)}`"
                    @click="drop(slot, id)"
                  >
                    {{ nameOf(id) }}
                    <span aria-hidden="true">×</span>
                  </GhostButton>
                </li>
              </ul>
            </div>
            <component :is="slot.DefaultEditor" v-else />
          </template>
          <template #actions>
            <div class="qb-loaded__toolbar">
              <GhostButton type="submit">Apply filter</GhostButton>
              <GhostButton variant="ghost" tone="neutral" @click="openSaved">
                Open saved filter
              </GhostButton>
              <label class="qb-loaded__fail">
                <GhostCheckbox v-model="failNext" size="sm" />
                Fail the next search
              </label>
            </div>
          </template>
        </GhostQueryBuilder>
      </form>
      <template #footer>
        <div class="qb-loaded__results">
          <p class="qb-loaded__summary" role="status">{{ summary }}</p>
          <ul class="qb-loaded__list">
            <li v-for="issue in matches" :key="issue.key">
              <GhostBadge tone="neutral" variant="outline">
                {{ issue.key }}
              </GhostBadge>
              {{ issue.title }}
            </li>
          </ul>
        </div>
      </template>
    </GhostCard>
  </div>
</template>

<style>
.qb-loaded {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-loaded__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-loaded__people,
.qb-loaded__results,
.qb-loaded__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.qb-loaded__toolbar,
.qb-loaded__chosen,
.qb-loaded__fail {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

/* The checkbox's target is wider than its box, so it needs room. */
.qb-loaded__toolbar {
  column-gap: var(--ghost-space-gap-lg);
}

.qb-loaded__chosen,
.qb-loaded__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-loaded__chosen > li,
.qb-loaded__list > li {
  margin: 0;
}

.qb-loaded__fail,
.qb-loaded__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

/*
 * The Field, Operator and built-in choice lists are portaled to <body>,
 * outside this example's theme scope, and a headless list paints nothing.
 * An app with its theme host on <html> or <body> can drop these rules: the
 * select recipe then reaches them. They copy that recipe's list, so the
 * example looks the same either way.
 */
.ghost-query-builder-listbox {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: var(--ghost-border-hairline-width, 1px) solid
    var(--ghost-elevation-3-border, CanvasText);
  border-radius: var(--ghost-radius-lg);
  box-shadow: var(--ghost-elevation-3-shadow);
  box-sizing: border-box;
  color: var(--ghost-surface-fg, CanvasText);
  font-family: var(--ghost-type-family-sans);
  /* At least as wide as its trigger; GhostSelectContent sets the width. */
  min-inline-size: var(--ghost-select-trigger-width, auto);
  padding: var(--ghost-space-inset-2xs);
  z-index: 50;
}

.ghost-query-builder-listbox [role='option'] {
  align-items: center;
  border-radius: var(--ghost-radius-sm);
  box-sizing: border-box;
  display: flex;
  font-size: var(--ghost-control-size-sm-font);
  min-block-size: var(--ghost-control-size-sm-min);
  padding-block: var(--ghost-control-size-sm-padding-block);
  padding-inline: var(--ghost-space-inset-sm);
  position: relative;
}

.ghost-query-builder-listbox [role='option']:hover {
  background-color: var(--ghost-surface-muted-bg);
}

.ghost-query-builder-listbox [role='option'][aria-selected='true'] {
  background-color: var(--ghost-surface-muted-bg);
  font-weight: var(--ghost-type-weight-medium);
}

/*
 * The fill alone is close to the hover tint, so a bar at the row's start
 * marks the chosen option, as in the select recipe.
 */
.ghost-query-builder-listbox
  [role='listbox']:not([aria-multiselectable='true'])
  [role='option'][aria-selected='true']::before {
  background-color: var(--ghost-action-primary-bg, Highlight);
  border-radius: var(--ghost-radius-pill);
  content: '';
  inline-size: var(--ghost-focus-ring-width, 2px);
  inset-block: var(--ghost-space-inset-2xs);
  inset-inline-start: var(--ghost-space-inset-2xs);
  position: absolute;
}

/* Where several options can be chosen, a check at the row's end. */
.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'] {
  padding-inline-end: calc(
    var(--ghost-space-inset-sm) + var(--ghost-action-icon-size) +
      var(--ghost-space-gap-sm)
  );
}

.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'][aria-selected='true'] {
  /* No bolder text: it would wrap a long label differently. */
  font-weight: inherit;
}

.ghost-query-builder-listbox
  [role='listbox'][aria-multiselectable='true']
  [role='option'][aria-selected='true']::after {
  background-color: currentColor;
  block-size: var(--ghost-action-icon-size);
  clip-path: polygon(28% 48%, 21% 56%, 43% 76%, 79% 35%, 71% 28%, 42% 61%);
  content: '';
  inline-size: var(--ghost-action-icon-size);
  inset-block: 0;
  inset-inline-end: var(--ghost-space-inset-sm);
  margin-block: auto;
  position: absolute;
}

.ghost-query-builder-listbox [role='option']:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-offset) * -1);
}

.ghost-query-builder-listbox [role='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted);
}

@media (forced-colors: active) {
  /* Forced colors drop the fill; the chosen row keeps the system highlight. */
  .ghost-query-builder-listbox [role='option'][aria-selected='true'] {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
    outline-color: HighlightText;
  }

  .ghost-query-builder-listbox [role='option'][aria-selected='true']::before {
    background-color: HighlightText;
  }

  .ghost-query-builder-listbox [role='option']:focus-visible {
    background-color: Highlight;
    color: HighlightText;
    forced-color-adjust: none;
  }
}
</style>
