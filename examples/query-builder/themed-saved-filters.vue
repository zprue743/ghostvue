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
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuGroup,
  GhostDropdownMenuItem,
  GhostDropdownMenuLabel,
  GhostDropdownMenuSeparator,
  GhostDropdownMenuTrigger,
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
  matchQueryExpression,
  resolveQueryPeriod,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryBuilderMessages,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryPeriod,
} from '@ghostvue/vue'

/*
 * Saved filters for the Tideline support queue. Opening one calls
 * `restore(saved, { apply: true })`. A filter saved before Severity was
 * retired opens with that condition marked: Apply is blocked until the user
 * picks another field or removes the condition, and the previous results
 * stay on screen under a themed alert. The builder's own controls and
 * editors (choice, yes/no, number, date) pick up their recipes inside
 * `.ghost-themed-scope`, so the CSS at the end only lays the screen out.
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
  {
    id: 'replyDue',
    label: 'Reply due',
    type: 'date',
    // `during` exists only on a field that lists it.
    operators: ['during', 'on', 'before', 'after', 'isMissing'],
    periods: ['today', 'tomorrow', 'thisWeek', 'nextWeek'],
  },
  {
    id: 'labels',
    label: 'Labels',
    type: 'choice',
    options: [
      { value: 'access', label: 'Access' },
      { value: 'billing', label: 'Billing' },
      { value: 'bug', label: 'Bug' },
    ],
    // A ticket has a list of labels, so the field takes the list operators
    // and leaves out those that compare a single value.
    operators: ['includesAny', 'includesAll', 'includesNone'],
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
  workspace: string
  channel: 'email' | 'chat' | 'phone'
  plan: 'free' | 'team' | 'business'
  escalated: boolean
  waitHours: number
  /** Calendar date. `null` when no reply is promised. */
  replyDue: string | null
  labels: readonly ('access' | 'billing' | 'bug')[]
}

const tickets: readonly Ticket[] = [
  {
    key: 'SUP-410',
    subject: 'Invoice INV-1048 downloads as an empty PDF',
    workspace: 'Northstar Studio',
    channel: 'email',
    plan: 'business',
    escalated: true,
    waitHours: 30,
    replyDue: '2026-12-28',
    labels: ['billing', 'bug'],
  },
  {
    key: 'SUP-411',
    subject: 'Cannot invite a second workspace admin',
    workspace: 'Fieldwork Labs',
    channel: 'chat',
    plan: 'team',
    escalated: false,
    waitHours: 2,
    replyDue: '2026-12-25',
    labels: ['access'],
  },
  {
    key: 'SUP-412',
    subject: 'Usage alerts stopped overnight',
    workspace: 'Canopy Digital',
    channel: 'phone',
    plan: 'business',
    escalated: false,
    waitHours: 26,
    replyDue: '2026-12-27',
    labels: ['bug'],
  },
  {
    key: 'SUP-413',
    subject: 'Password reset link expired',
    workspace: 'Harbor & Co.',
    channel: 'email',
    plan: 'free',
    escalated: false,
    waitHours: 50,
    replyDue: null,
    labels: [],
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
    id: 'due',
    name: 'Reply due this week',
    json: JSON.stringify(
      expression('and', [rule('r-due', 'replyDue', 'during', 'thisWeek')]),
    ),
  },
  {
    id: 'no-bug',
    name: 'Not labelled Bug',
    json: JSON.stringify(
      expression('and', [rule('r-labels', 'labels', 'includesNone', ['bug'])]),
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

/*
 * "Reply due this week" is saved as the period, not as dates, so it stays
 * right next week. The app says what today is. This demo uses a fixed day; an
 * app takes the current date in the user's time zone.
 */
const today = '2026-12-25'
const resolvePeriod = (period: GhostQueryPeriod) =>
  resolveQueryPeriod(period, { today })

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
    rows: tickets.filter((ticket) =>
      matchQueryExpression(expression, ticket, { resolvePeriod }),
    ),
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

/*
 * Reset returns the draft to the applied filter, so the open filter is the
 * applied one again: take back its name and drop a pending repair, or the
 * next Apply and Save a copy would use the name of a filter that never
 * applied.
 */
function resetDraft(reset: () => void): void {
  openedName.value = results.value.name
  needsRepair.value = null
  message.value = ''
  reset()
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
const labelNames = { access: 'Access', billing: 'Billing', bug: 'Bug' }

function describeTicket({ workspace, labels }: Ticket): string {
  const names = labels.map((label) => labelNames[label])
  return names.length === 0 ? workspace : `${workspace}. ${names.join(', ')}`
}
</script>

<template>
  <div class="qb-saved ghost-themed-scope">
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
              <GhostSelectContent>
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
          <!--
            One menu for each condition and group. The builder moves focus after
            a choice: to the copy, or back to this button. It also announces
            the result.
          -->
          <template #itemActions="item">
            <GhostDropdownMenu>
              <GhostDropdownMenuTrigger
                :as="GhostButton"
                variant="ghost"
                tone="neutral"
                :disabled="item.disabled"
                :aria-label="`Actions for ${item.name}${item.summary && `: ${item.summary}`}`"
              >
                Actions
              </GhostDropdownMenuTrigger>
              <GhostDropdownMenuContent placement="bottom-end">
                <GhostDropdownMenuItem @select="item.duplicate()">
                  Duplicate
                </GhostDropdownMenuItem>
                <GhostDropdownMenuItem
                  :disabled="!item.canMoveUp"
                  @select="item.move(-1)"
                >
                  Move up
                </GhostDropdownMenuItem>
                <GhostDropdownMenuItem
                  :disabled="!item.canMoveDown"
                  @select="item.move(1)"
                >
                  Move down
                </GhostDropdownMenuItem>
                <template v-if="item.groups.length > 0">
                  <GhostDropdownMenuSeparator />
                  <GhostDropdownMenuGroup
                    :aria-labelledby="`qb-saved-move-${item.id}`"
                  >
                    <GhostDropdownMenuLabel :id="`qb-saved-move-${item.id}`">
                      Move to
                    </GhostDropdownMenuLabel>
                    <GhostDropdownMenuItem
                      v-for="group in item.groups"
                      :key="group.id"
                      @select="item.moveTo(group.id)"
                    >
                      {{ group.name }}
                    </GhostDropdownMenuItem>
                  </GhostDropdownMenuGroup>
                </template>
              </GhostDropdownMenuContent>
            </GhostDropdownMenu>
          </template>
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
              <!--
                aria-disabled, not disabled: a disabled button would lose
                keyboard focus when it is pressed. Without edits, it changes
                nothing.
              -->
              <GhostButton
                variant="ghost"
                tone="neutral"
                :aria-disabled="dirty ? undefined : 'true'"
                @click="dirty && resetDraft(reset)"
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
          <span class="qb-saved__ticket-subject">
            {{ ticket.subject }}
            <span class="qb-saved__wait">{{ describeTicket(ticket) }}</span>
          </span>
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
            <span v-if="ticket.replyDue" class="qb-saved__wait">
              Reply due {{ ticket.replyDue }}
            </span>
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
  grid-template-columns: minmax(0, 1fr);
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
  display: grid;
  flex: 1 1 12rem;
  min-inline-size: 0;
}

.qb-saved__ticket-meta {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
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
