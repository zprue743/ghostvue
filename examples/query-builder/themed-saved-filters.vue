<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostInlineAlert,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryBuilderMessages,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryGroup,
  type GhostQueryRule,
} from '@ghostvue/vue'

/*
 * Saved filters for the fictional Tidewater support queue. Opening one calls
 * `restore(saved, { apply: true })`. A filter saved before Severity was
 * retired opens with that condition marked: Apply is blocked until the user
 * picks another field or removes the condition, and the previous results
 * stay on screen under a themed alert. The builder's own editors (choice,
 * yes/no, number) sit inside `.ghost-themed-scope`; the token CSS at the end
 * paints the controls the builder renders itself.
 */

const fields = defineQueryFields([
  {
    id: 'channel',
    label: 'Channel',
    type: 'choice',
    options: [
      { value: 'email', label: 'Email' },
      { value: 'chat', label: 'Chat' },
      { value: 'phone', label: 'Phone' },
    ],
  },
  {
    id: 'plan',
    label: 'Plan',
    type: 'choice',
    options: [
      { value: 'free', label: 'Free' },
      { value: 'team', label: 'Team' },
      { value: 'business', label: 'Business' },
    ],
  },
  { id: 'escalated', label: 'Escalated', type: 'boolean', operators: ['is'] },
  {
    id: 'waitHours',
    label: 'Waiting (hours)',
    type: 'number',
    min: 0,
    operators: ['greaterThanOrEqual', 'lessThan'],
  },
  // Replaced by Plan. Kept so saved filters that use it stay readable.
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)
type Fields = typeof fields
type QueueExpression = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>

interface Ticket {
  key: string
  subject: string
  channel: 'email' | 'chat' | 'phone'
  plan: 'free' | 'team' | 'business'
  escalated: boolean
  waitHours: number
}

const tickets: readonly Ticket[] = [
  {
    key: 'SUP-410',
    subject: 'Invoices export as an empty file',
    channel: 'email',
    plan: 'business',
    escalated: true,
    waitHours: 30,
  },
  {
    key: 'SUP-411',
    subject: 'Cannot invite a second admin',
    channel: 'chat',
    plan: 'team',
    escalated: false,
    waitHours: 2,
  },
  {
    key: 'SUP-412',
    subject: 'Calendar sync stopped overnight',
    channel: 'phone',
    plan: 'business',
    escalated: false,
    waitHours: 26,
  },
  {
    key: 'SUP-413',
    subject: 'Password reset link expired',
    channel: 'email',
    plan: 'free',
    escalated: false,
    waitHours: 50,
  },
]

function rule(id: string, field: string, operator: string, value?: unknown) {
  return value === undefined
    ? { kind: 'rule', id, field, operator }
    : { kind: 'rule', id, field, operator, value }
}

function expression(combinator: 'and' | 'or', children: unknown[]) {
  return {
    version: 1,
    root: { kind: 'group', id: 'g-root', combinator, not: false, children },
  }
}

interface SavedFilter {
  id: string
  name: string
  /** Saved filters are JSON text, as an app would store them. */
  json: string
}

const savedFilters = ref<SavedFilter[]>([
  {
    id: 'business',
    name: 'Business plan, escalated',
    json: JSON.stringify(
      expression('and', [
        rule('r-plan', 'plan', 'is', 'business'),
        rule('r-escalated', 'escalated', 'is', true),
      ]),
    ),
  },
  {
    id: 'waiting',
    name: 'Waiting a day or more',
    json: JSON.stringify(
      expression('and', [
        rule('r-wait', 'waitHours', 'greaterThanOrEqual', 24),
      ]),
    ),
  },
  {
    // Saved before Severity was retired in favour of Plan.
    id: 'legacy',
    name: 'Q3 critical queue',
    json: JSON.stringify(
      expression('and', [
        rule('r-channel', 'channel', 'isNot', 'chat'),
        rule('r-severity', 'severity', 'is', 'critical'),
      ]),
    ),
  },
])

/* Example code, not a GhostVue API: a matcher for this example's fields. */
function matchGroup(
  group: GhostQueryDeepReadonly<GhostQueryGroup<Fields>>,
  ticket: Ticket,
): boolean {
  const results = group.children.map((child) =>
    child.kind === 'group'
      ? matchGroup(child, ticket)
      : matchRule(child, ticket),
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
  ticket: Ticket,
): boolean {
  // Applied rules never name the retired Severity field: Apply blocks it.
  const actual = ticket[rule.field]
  switch (rule.operator) {
    case 'is':
      return actual === rule.value
    case 'isNot':
      return actual !== rule.value
    case 'isAnyOf':
      return rule.value.some((value) => value === actual)
    case 'isNoneOf':
      return !rule.value.some((value) => value === actual)
    case 'greaterThanOrEqual':
      return typeof actual === 'number' && actual >= rule.value
    case 'lessThan':
      return typeof actual === 'number' && actual < rule.value
    default:
      // Every ticket has every field, so presence checks are trivial here.
      return rule.operator === 'isPresent'
  }
}

// The builder's default wording talks about issues; this queue holds tickets.
const messages: Partial<GhostQueryBuilderMessages> = {
  notLabel: 'NOT: exclude tickets that match this group',
  emptyRoot: 'No conditions. All tickets match.',
}

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const results = shallowRef<{
  revision: number
  name: string
  rows: readonly Ticket[]
}>({ revision: 0, name: 'All tickets', rows: tickets })
const selectedId = ref<string | undefined>('waiting')
// The filter that is open in the builder, applied or not.
const openedName = ref('Business plan, escalated')
// The queue opens on the first saved filter, applied at revision 1.
const initialFilter: unknown = JSON.parse(savedFilters.value[0]?.json ?? '{}')
const message = ref('')
// Name of an opened filter that needs repair; its results are not shown yet.
const needsRepair = ref<string | null>(null)

function onApply({ expression, revision }: GhostQueryApplyEvent<Fields>) {
  needsRepair.value = null
  showResults(expression, revision)
}

function showResults(expression: QueueExpression, revision: number): void {
  results.value = {
    revision,
    name: openedName.value,
    rows: tickets.filter((ticket) => matchGroup(expression.root, ticket)),
  }
}

// `apply-default` applies the first filter without an `apply` event.
onMounted(() => {
  const current = builder.value
  if (current?.applied) showResults(current.applied, current.revision)
})

function openSelected(): void {
  const current = builder.value
  const filter = savedFilters.value.find(
    (candidate) => candidate.id === selectedId.value,
  )
  if (!current || !filter) return
  // restore() discards unapplied edits, so ask first.
  if (
    current.dirty &&
    !window.confirm(`Discard your unapplied edits and open “${filter.name}”?`)
  ) {
    return
  }
  // Saved JSON is untrusted input: parse failures and malformed filters end
  // in the same message, and nothing changes.
  let input: unknown
  try {
    input = JSON.parse(filter.json)
  } catch {
    message.value = `“${filter.name}” cannot be opened.`
    return
  }
  openedName.value = filter.name
  const result = current.restore(input, { apply: true })
  if (!result.ok) {
    message.value = `“${filter.name}” cannot be opened.`
  } else if (result.applied) {
    message.value = `Opened “${filter.name}”.`
  } else {
    needsRepair.value = filter.name
    message.value = ''
  }
}

/* Save stores the applied filter under the name it was opened with, plus "copy". */
function saveCopy(applied: QueueExpression | null): void {
  if (!applied) return
  const name = `${results.value.name} (copy)`
  savedFilters.value.push({
    id: `copy-${String(savedFilters.value.length + 1)}`,
    name,
    json: JSON.stringify(applied),
  })
  message.value = `Saved the applied filter as “${name}”.`
}

const resultSummary = computed(() => {
  const count = results.value.rows.length
  const tickets = count === 1 ? '1 ticket' : `${String(count)} tickets`
  return `${results.value.name}: ${tickets}.`
})

const planLabels = { free: 'Free', team: 'Team', business: 'Business' }
const channelLabels = { email: 'Email', chat: 'Chat', phone: 'Phone' }
</script>

<template>
  <div class="qb-saved qb-themed ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-saved-heading">
      <template #header>
        <div class="qb-saved__header">
          <h2 id="qb-saved-heading" class="qb-saved__title">Support queue</h2>
          <div class="qb-saved__picker">
            <span id="qb-saved-picker-label" class="qb-saved__label">
              Saved filter
            </span>
            <GhostSelect v-model="selectedId" placeholder="Choose a filter">
              <GhostSelectTrigger aria-labelledby="qb-saved-picker-label">
                <GhostSelectValue />
              </GhostSelectTrigger>
              <GhostSelectContent :offset="6">
                <GhostSelectOption
                  v-for="filter in savedFilters"
                  :key="filter.id"
                  :value="filter.id"
                >
                  {{ filter.name }}
                </GhostSelectOption>
              </GhostSelectContent>
            </GhostSelect>
            <GhostButton
              variant="outline"
              tone="neutral"
              :disabled="selectedId === undefined"
              @click="openSelected"
            >
              Open filter
            </GhostButton>
          </div>
          <p class="qb-saved__note" role="status">{{ message }}</p>
        </div>
      </template>

      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-saved-heading"
          :fields="fields"
          :messages="messages"
          :default-expression="initialFilter"
          apply-default
          @apply="onApply"
        >
          <template #actions="{ reset, dirty, applied, appliedIssues, issues }">
            <!--
              The alert is not a live region: the builder's status region
              already announces "Saved filter opened. 1 condition needs
              attention." when the filter is restored.
            -->
            <GhostInlineAlert
              v-if="needsRepair && issues.length > 0"
              :heading-level="3"
              tone="danger"
              variant="soft"
            >
              <template #title>“{{ needsRepair }}” needs repair</template>
              <template #message>
                It uses a field that was retired. Choose another field or remove
                the marked condition, then apply. The results below still belong
                to “{{ results.name }}”.
              </template>
            </GhostInlineAlert>
            <div class="qb-saved__toolbar">
              <GhostButton type="submit">Apply filter</GhostButton>
              <GhostButton
                variant="outline"
                tone="neutral"
                :disabled="applied === null || appliedIssues.length > 0"
                @click="saveCopy(applied)"
              >
                {{ dirty ? 'Save applied filter' : 'Save a copy' }}
              </GhostButton>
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
    </GhostCard>

    <GhostCard as="section" aria-labelledby="qb-saved-results-heading">
      <template #header>
        <div class="qb-saved__header">
          <h3 id="qb-saved-results-heading" class="qb-saved__title">Tickets</h3>
          <p class="qb-saved__note" role="status">{{ resultSummary }}</p>
        </div>
      </template>
      <ul class="qb-saved__tickets">
        <li v-for="ticket in results.rows" :key="ticket.key">
          <span class="qb-saved__ticket-key">{{ ticket.key }}</span>
          <span class="qb-saved__ticket-subject">{{ ticket.subject }}</span>
          <span class="qb-saved__ticket-meta">
            <GhostBadge tone="neutral" variant="soft">
              {{ channelLabels[ticket.channel] }}
            </GhostBadge>
            <GhostBadge tone="accent" variant="soft">
              {{ planLabels[ticket.plan] }}
            </GhostBadge>
            <GhostBadge v-if="ticket.escalated" tone="danger" variant="soft">
              Escalated
            </GhostBadge>
            <span class="qb-saved__wait">{{ ticket.waitHours }} h</span>
          </span>
        </li>
        <li v-if="results.rows.length === 0">No tickets match this filter.</li>
      </ul>
    </GhostCard>
  </div>
</template>

<style>
/* Page layout: the filter card above the ticket list. */
.qb-saved {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 52rem;
}

.qb-saved__header {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-saved__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-saved__picker {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.qb-saved__label,
.qb-saved__note,
.qb-saved__wait {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.qb-saved__note:empty {
  display: none;
}

.qb-saved__toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.qb-saved__tickets {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-saved__tickets > li {
  align-items: center;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-muted);
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  margin: 0;
  padding-block: var(--ghost-space-inset-xs);
}

.qb-saved__ticket-key {
  font-weight: var(--ghost-type-weight-semibold);
  white-space: nowrap;
}

.qb-saved__ticket-subject {
  flex: 1 1 12rem;
  min-inline-size: 0;
}

.qb-saved__ticket-meta {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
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
