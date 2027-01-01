<script setup lang="ts">
/*
 * The opt-in query builder recipe themes the headless builder from its
 * documented hooks: group frames and indentation, condition rows that wrap
 * at phone width, and the negated, invalid, retired, disabled and read-only
 * states. It needs a palette and `base.css` (or `default.css`) and a theme
 * scope around the builder: `.ghost-theme` on the app, or
 * `.ghost-themed-scope` here. `@ghostvue/themes` never loads it for you.
 */
import '@ghostvue/themes/recipes/query-builder.css'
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
  type GhostQueryValueSlotProps,
} from '@ghostvue/vue'

/*
 * A themed person lookup in the `value` slot. The Assignee and Reviewer
 * fields (`editor: 'person'`) render a themed GhostCombobox that searches
 * the Tideline team directory; Title keeps the built-in editor, which
 * picks up the input recipe through `.ghost-themed-scope`.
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
type PersonSlot = Extract<
  GhostQueryValueSlotProps<Fields>,
  { fieldId: 'assignee' | 'reviewer' }
>

interface Person {
  id: string
  name: string
  team: string
}

const people: readonly Person[] = [
  { id: 'maya', name: 'Maya Chen', team: 'Deploys' },
  { id: 'marcus', name: 'Marcus Reed', team: 'Deploys' },
  { id: 'priya', name: 'Priya Raman', team: 'Billing' },
  { id: 'jonas', name: 'Jonas Weber', team: 'Billing' },
  { id: 'amara', name: 'Amara Osei', team: 'Edge' },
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
    key: 'TL-301',
    title: 'Rollback dialog cuts off long project names',
    assignee: 'priya',
    reviewer: 'maya',
  },
  {
    key: 'TL-302',
    title: 'Usage chart shows yesterday after midnight',
    assignee: 'marcus',
    reviewer: null,
  },
  {
    key: 'TL-303',
    title: 'Invoice webhook retries forever on a revoked token',
    assignee: 'priya',
    reviewer: 'amara',
  },
  {
    key: 'TL-304',
    title: 'Onboarding skips the billing contact step',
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

function onPick(slot: PersonSlot, value: string | undefined): void {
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

/*
 * Clearing the input removes the chosen person from the draft, so an empty
 * lookup never applies the previous person: Apply then reports the missing
 * value. This listens to `search`, which fires on every edit of the input;
 * `update:search` stays quiet when the cleared text equals the starting
 * query, which is empty while the input shows a restored name.
 */
function onTyped(slot: PersonSlot, query: string): void {
  if (query.trim() !== '' || slot.value === undefined) return
  picked.delete(slot.rule.id)
  slot.setValue(undefined)
}
</script>

<template>
  <div class="qb-people ghost-themed-scope">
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
              @search="onTyped(slot, $event.query)"
            >
              <GhostComboboxInput
                :id="slot.controlProps.id"
                :aria-labelledby="slot.controlProps['aria-labelledby']"
                :aria-describedby="slot.controlProps['aria-describedby']"
                placeholder="Search people"
                spellcheck="false"
                @vue:unmounted="forget(slot.rule.id)"
              />
              <GhostComboboxContent>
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
              <!--
                aria-disabled, not disabled: a disabled button would lose
                keyboard focus when it is pressed. Without edits, it changes
                nothing.
              -->
              <GhostButton
                variant="ghost"
                tone="neutral"
                :aria-disabled="dirty ? undefined : 'true'"
                @click="dirty && reset()"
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
