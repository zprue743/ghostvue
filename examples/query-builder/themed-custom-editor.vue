<script setup lang="ts">
import { computed, onMounted, reactive, shallowRef, useTemplateRef } from 'vue'

import {
  GhostAvatar,
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxInput,
  GhostComboboxOption,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryBuilderMessages,
  type GhostQueryDeepReadonly,
  type GhostQueryGroup,
  type GhostQueryRule,
  type GhostQueryValueSlotPropsFor,
} from '@ghostvue/vue'

/*
 * A themed person lookup in the `value` slot. The Assignee and Reviewer
 * fields (`editor: 'person'`) render a themed GhostCombobox that searches
 * the fictional Tidewater team directory; Title keeps the built-in editor,
 * which picks up the input recipe through `.ghost-themed-scope`.
 */

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text', operators: ['contains'] },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'text',
    editor: 'person',
    operators: ['equals', 'notEquals', 'isMissing', 'isPresent'],
  },
  {
    id: 'reviewer',
    label: 'Reviewer',
    type: 'text',
    editor: 'person',
    operators: ['equals', 'notEquals', 'isMissing', 'isPresent'],
  },
] as const)
type Fields = typeof fields
type PersonSlot = GhostQueryValueSlotPropsFor<Fields, 'assignee' | 'reviewer'>

interface Person {
  id: string
  name: string
  team: string
}

const people: readonly Person[] = [
  { id: 'maya', name: 'Maya Chen', team: 'Mobile' },
  { id: 'marcus', name: 'Marcus Reed', team: 'Mobile' },
  { id: 'priya', name: 'Priya Natarajan', team: 'Sync' },
  { id: 'jonas', name: 'Jonas Weber', team: 'Sync' },
  { id: 'amara', name: 'Amara Okafor', team: 'Quality' },
]

interface Issue {
  key: string
  title: string
  // `null` is unassigned: a missing value, not an empty string.
  assignee: string | null
  reviewer: string | null
}

const issues: readonly Issue[] = [
  {
    key: 'TW-301',
    title: 'Sync conflict dialog cuts off long names',
    assignee: 'priya',
    reviewer: 'maya',
  },
  {
    key: 'TW-302',
    title: 'Widget shows yesterday after midnight',
    assignee: 'marcus',
    reviewer: null,
  },
  {
    key: 'TW-303',
    title: 'Sync retries forever on a revoked token',
    assignee: 'priya',
    reviewer: 'amara',
  },
  {
    key: 'TW-304',
    title: 'Onboarding skips the notification prompt',
    assignee: null,
    reviewer: null,
  },
]

const myQueue = {
  version: 1,
  root: {
    kind: 'group',
    id: 'g-root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-assignee',
        field: 'assignee',
        operator: 'equals',
        value: 'priya',
      },
      {
        kind: 'rule',
        id: 'r-reviewer',
        field: 'reviewer',
        operator: 'isPresent',
      },
    ],
  },
}

/* Example code, not a GhostVue API: a matcher for this example's operators. */
function matchGroup(
  group: GhostQueryDeepReadonly<GhostQueryGroup<Fields>>,
  issue: Issue,
): boolean {
  const results = group.children.map((child) =>
    child.kind === 'group' ? matchGroup(child, issue) : matchRule(child, issue),
  )
  const matched =
    results.length === 0 ||
    (group.combinator === 'and'
      ? results.every(Boolean)
      : results.some(Boolean))
  return group.not ? !matched : matched
}

function matchRule(
  rule: GhostQueryDeepReadonly<GhostQueryRule<Fields>>,
  issue: Issue,
): boolean {
  const actual = issue[rule.field]
  if (rule.operator === 'isMissing') return actual === null
  if (rule.operator === 'isPresent') return actual !== null
  // A missing value never matches a comparison, including "does not equal".
  if (actual === null) return false
  switch (rule.operator) {
    case 'contains':
      return actual.toLowerCase().includes(rule.value.toLowerCase())
    case 'equals':
      return actual === rule.value
    case 'notEquals':
      return actual !== rule.value
    default:
      return false
  }
}

/*
 * Remove buttons and announcements describe a condition by its value. The
 * expression stores person ids, so show names there too. This example's
 * fields only hold text values.
 */
const messages: Partial<GhostQueryBuilderMessages> = {
  value: (value, field) => {
    if (typeof value !== 'string') return JSON.stringify(value)
    return field?.editor === 'person' ? personName(value, value) : value
  },
}

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const applied = shallowRef<{ revision: number; rows: readonly Issue[] } | null>(
  null,
)

function onApply({ expression, revision }: GhostQueryApplyEvent<Fields>) {
  applied.value = {
    revision,
    rows: issues.filter((issue) => matchGroup(expression.root, issue)),
  }
}

// `apply-default` applies the queue at revision 1 without an `apply` event.
onMounted(() => {
  const current = builder.value
  if (current?.applied) {
    onApply({ expression: current.applied, revision: current.revision })
  }
})

const summary = computed(() => {
  if (!applied.value) return ''
  const count = applied.value.rows.length
  const matches =
    count === 1 ? '1 issue matches' : `${String(count)} issues match`
  return `Revision ${String(applied.value.revision)}: ${matches}.`
})

function personName(id: string | null, fallback: string): string {
  return people.find((person) => person.id === id)?.name ?? fallback
}

/* ---------------------------------------------------------------------------
 * Person lookup. The combobox value is a person id, which is what the
 * expression stores, so renaming someone never breaks a saved filter.
 * ------------------------------------------------------------------------- */

/*
 * Query per rule id. The combobox owns its input text; this copy filters the
 * options and decides whether the input holds a name nobody picked yet. The
 * entry lives as long as the editor: the builder remounts editors on a field
 * change, restore, reset and clear.
 */
const queries = reactive(new Map<string, string>())

/*
 * Name of the person picked last per rule. The combobox reports the picked
 * name as its new query, sometimes before the slot re-renders with the new
 * value, so the pending check compares against this rather than `slot.value`.
 */
const picked = new Map<string, string>()

function selectedPerson(slot: PersonSlot): Person | undefined {
  return people.find((person) => person.id === slot.value)
}

function matchingPeople(slot: PersonSlot): readonly Person[] {
  const query = (queries.get(slot.rule.id) ?? '').trim().toLowerCase()
  // The input shows the chosen name after a pick; list everyone then.
  if (query === '' || query === selectedPerson(slot)?.name.toLowerCase()) {
    return people
  }
  return people.filter((person) =>
    `${person.name} ${person.team}`.toLowerCase().includes(query),
  )
}

function forget(ruleId: string): void {
  queries.delete(ruleId)
  picked.delete(ruleId)
}

function onPick(slot: PersonSlot, value: string | string[] | undefined): void {
  if (Array.isArray(value)) return
  const person = people.find((candidate) => candidate.id === value)
  if (person) picked.set(slot.rule.id, person.name)
  else picked.delete(slot.rule.id)
  slot.setPending(null)
  slot.setValue(person?.id)
}

/*
 * Typed text that is not the chosen name blocks Apply as pending, so Enter
 * in the form cannot apply the previous person by accident. Leaving the
 * input restores the chosen name, which clears the pending state.
 */
function onSearch(slot: PersonSlot, query: string): void {
  queries.set(slot.rule.id, query)
  const typed = query.trim()
  const chosen = picked.get(slot.rule.id) ?? selectedPerson(slot)?.name ?? ''
  slot.setPending(
    typed === '' || typed === chosen ? null : 'Choose a person from the list.',
  )
}
</script>

<template>
  <div class="qb-people qb-themed ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-people-heading">
      <template #header>
        <h2 id="qb-people-heading" class="qb-people__title">Review queue</h2>
      </template>
      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-people-heading"
          :fields="fields"
          :default-expression="myQueue"
          :messages="messages"
          apply-default
          @apply="onApply"
        >
          <!-- A person lookup for Assignee and Reviewer, the built-in editor otherwise. -->
          <template #value="slot">
            <GhostCombobox
              v-if="slot.fieldId === 'assignee' || slot.fieldId === 'reviewer'"
              :model-value="selectedPerson(slot)?.id"
              :disabled="slot.controlProps.disabled"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              @update:model-value="onPick(slot, $event)"
              @update:search="onSearch(slot, $event)"
            >
              <GhostComboboxInput
                :id="slot.controlProps.id"
                :aria-labelledby="slot.controlProps['aria-labelledby']"
                :aria-describedby="slot.controlProps['aria-describedby']"
                placeholder="Search people"
                spellcheck="false"
                @vue:unmounted="forget(slot.rule.id)"
              />
              <GhostComboboxContent :offset="6">
                <GhostComboboxOption
                  v-for="person in matchingPeople(slot)"
                  :key="person.id"
                  :value="person.id"
                  :text-value="person.name"
                  class="qb-people__option"
                >
                  <span aria-hidden="true">
                    <GhostAvatar size="sm" :name="person.name" />
                  </span>
                  <span>{{ person.name }}</span>
                  <span class="qb-people__team">{{ person.team }}</span>
                </GhostComboboxOption>
                <GhostComboboxEmpty
                  >No one on the team matches.</GhostComboboxEmpty
                >
              </GhostComboboxContent>
            </GhostCombobox>
            <component :is="slot.DefaultEditor" v-else />
          </template>
          <template #actions="{ reset, dirty }">
            <div class="qb-people__toolbar">
              <GhostButton type="submit">Apply filter</GhostButton>
              <GhostButton
                variant="ghost"
                tone="neutral"
                :disabled="!dirty"
                @click="reset()"
              >
                Reset
              </GhostButton>
            </div>
          </template>
        </GhostQueryBuilder>
      </form>
      <template #footer>
        <div class="qb-people__results">
          <p class="qb-people__summary" role="status">{{ summary }}</p>
          <ul v-if="applied" class="qb-people__list">
            <li v-for="issue in applied.rows" :key="issue.key">
              <GhostBadge tone="neutral" variant="outline">
                {{ issue.key }}
              </GhostBadge>
              <span class="qb-people__issue">{{ issue.title }}</span>
              <span class="qb-people__team">
                {{ personName(issue.assignee, 'Unassigned') }} ·
                {{ personName(issue.reviewer, 'No reviewer') }}
              </span>
            </li>
          </ul>
        </div>
      </template>
    </GhostCard>
  </div>
</template>

<style>
.qb-people {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 48rem;
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-people__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-people__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

/* Avatar, name and team on one line inside each option. */
.qb-people__option {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.qb-people__team,
.qb-people__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.qb-people__results {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

.qb-people__list {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-people__list > li {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
  margin: 0;
}

.qb-people__issue {
  flex: 1 1 14rem;
  min-inline-size: 0;
}

/*
 * Builder-owned controls. @ghostvue/themes has no query builder recipe, so
 * the parts GhostQueryBuilder renders itself (group frames, connectors, the
 * Field and Operator selects and their portaled lists, Remove, Add condition
 * and Add group, issues) are painted here from semantic tokens. Selectors
 * use child combinators because nested primitives have parts of their own,
 * and never the value part's name, which nested selects reuse. The same
 * block appears in every themed query builder example.
 */
.qb-themed .ghost-query-builder {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

/* Header and conditions take full rows; Add condition and Add group share one. */
.qb-themed [data-part='group'] {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md) var(--ghost-space-gap-sm);
  min-inline-size: 0;
}

.qb-themed
  [data-part='group']
  > :not([data-part='add-rule'], [data-part='add-group']) {
  flex: 1 1 100%;
  min-inline-size: 0;
}

.qb-themed [data-part='group'][data-depth='2'],
.qb-themed [data-part='group'][data-depth='3'] {
  background-color: var(--ghost-surface-muted-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-muted);
  border-radius: var(--ghost-radius-md);
  padding: var(--ghost-space-inset-sm);
}

.qb-themed [data-part='group-header'],
.qb-themed [data-part='combinator'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.qb-themed [data-part='group-name'] {
  color: var(--ghost-text-default);
  flex-basis: 100%;
  font-weight: var(--ghost-type-weight-semibold);
}

.qb-themed [data-part='combinator'] > span,
.qb-themed [data-part='rule'] > * > [data-part='label'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
}

.qb-themed [data-part='children'] {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-themed [data-part='children'] > li {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  margin: 0;
  min-inline-size: 0;
}

.qb-themed [data-part='connector'] {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-semibold);
}

.qb-themed [data-part='rule'] {
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

/* Field, Operator and Value columns share the row and wrap at phone width. */
.qb-themed [data-part='rule'] > :not([data-part='remove']) {
  align-content: start;
  align-self: start;
  display: grid;
  flex: 1 1 10rem;
  gap: var(--ghost-space-gap-xs);
  min-inline-size: 0;
}

/* A restored condition on a retired or unknown field, until it is repaired. */
.qb-themed [data-part='rule'][data-retired] {
  border-inline-start: 3px solid var(--ghost-border-danger);
  padding-inline-start: var(--ghost-space-inset-sm);
}

/* Its stored operator and value show as text, beside the Field control. */
.qb-themed [data-part='rule'][data-retired] > span {
  align-self: center;
  color: var(--ghost-text-muted);
}

.qb-themed [data-part='issue'] {
  color: var(--ghost-text-danger);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

/* Builder-owned select triggers; slot editors bring their own recipe. */
.qb-themed
  [data-part='rule']
  > *
  > button[role='combobox']:not(.ghost-select-trigger) {
  align-items: center;
  background-color: var(--ghost-surface-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-action-radius);
  box-sizing: border-box;
  color: var(--ghost-text-default);
  display: flex;
  font: inherit;
  font-size: var(--ghost-control-size-md-font);
  min-block-size: var(--ghost-control-size-md-min);
  padding-block: var(--ghost-control-size-md-padding-block);
  padding-inline: var(--ghost-control-size-md-padding-inline);
  text-align: start;
}

.qb-themed
  [data-part='rule']
  > *
  > button[role='combobox']:not(.ghost-select-trigger):hover {
  border-color: var(--ghost-border-strong);
}

.qb-themed
  [data-part='rule']
  > *
  > button[role='combobox']:not(.ghost-select-trigger)[aria-invalid='true'] {
  border-color: var(--ghost-border-danger);
}

.qb-themed [data-part='remove'],
.qb-themed [data-part='add-rule'],
.qb-themed [data-part='add-group'] {
  background-color: var(--ghost-surface-bg);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-action-radius);
  color: var(--ghost-text-default);
  cursor: pointer;
  font: inherit;
  font-size: var(--ghost-control-size-sm-font);
  min-block-size: var(--ghost-control-size-sm-min);
  padding-inline: var(--ghost-control-size-sm-padding-inline);
  text-align: start;
}

.qb-themed [data-part='remove'] {
  background-color: transparent;
  border-color: transparent;
  color: var(--ghost-text-muted);
}

.qb-themed
  :is(
    [data-part='remove'],
    [data-part='add-rule'],
    [data-part='add-group']
  ):hover {
  background-color: var(--ghost-surface-muted-bg);
}

.qb-themed
  :is(
    [data-part='remove'],
    [data-part='add-rule'],
    [data-part='add-group'],
    [data-part='rule'] > * > button[role='combobox']
  ):focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: var(--ghost-focus-ring-offset);
}

/* The Field, Operator and choice Value lists are portaled to <body>. */
.ghost-query-builder-listbox {
  background-color: var(--ghost-elevation-3-bg);
  border: var(--ghost-border-hairline-width) solid
    var(--ghost-elevation-3-border);
  border-radius: var(--ghost-radius-lg);
  box-shadow: var(--ghost-elevation-3-shadow);
  box-sizing: border-box;
  color: var(--ghost-surface-fg);
  font-family: var(--ghost-type-family-sans);
  padding: var(--ghost-space-inset-2xs);
  z-index: 50;
}

.ghost-query-builder-listbox [role='option'] {
  border-radius: var(--ghost-radius-sm);
  font-size: var(--ghost-control-size-sm-font);
  padding-block: var(--ghost-control-size-sm-padding-block);
  padding-inline: var(--ghost-space-inset-sm);
}

.ghost-query-builder-listbox [role='option']:hover,
.ghost-query-builder-listbox [role='option'][aria-selected='true'] {
  background-color: var(--ghost-surface-muted-bg);
}

.ghost-query-builder-listbox [role='option']:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: calc(var(--ghost-focus-ring-offset) * -1);
}

.ghost-query-builder-listbox [role='option'][aria-disabled='true'] {
  color: var(--ghost-text-muted);
}

@media (forced-colors: active) {
  .ghost-query-builder-listbox [role='option']:focus-visible {
    background-color: Highlight;
    color: HighlightText;
  }
}
</style>
