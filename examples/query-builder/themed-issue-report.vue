<script setup lang="ts">
import {
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  type PropType,
} from 'vue'

import {
  CalendarDate,
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostInput,
  GhostNumberInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTable,
  parseDate,
  type GhostDatePickerError,
  type GhostDatePickerValue,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryGroup,
  type GhostQueryRule,
  type GhostQueryValueSlotPropsFor,
} from '@ghostvue/vue'

/*
 * A themed issue report for the fictional Tidewater mobile app. The builder
 * is the headless GhostQueryBuilder: @ghostvue/themes has no query builder
 * recipe yet. Every value editor is a themed part rendered in the `value`
 * slot, the toolbar and results are themed parts, and the radios and NOT
 * checkbox the builder renders pick up their recipes through
 * `.ghost-themed-scope`. Only the controls the builder paints itself need
 * the token CSS at the end of this file.
 */

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    operators: ['is', 'isNot'],
    options: [
      { value: 'open', label: 'Open' },
      { value: 'inProgress', label: 'In progress' },
      { value: 'closed', label: 'Closed' },
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    operators: ['is', 'isNot'],
    options: [
      { value: 'urgent', label: 'Urgent' },
      { value: 'high', label: 'High' },
      { value: 'normal', label: 'Normal' },
      { value: 'low', label: 'Low' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean', operators: ['is'] },
  {
    id: 'title',
    label: 'Title',
    type: 'text',
    operators: ['contains', 'notContains', 'startsWith', 'equals'],
  },
  {
    id: 'estimate',
    label: 'Estimate (points)',
    type: 'number',
    min: 0,
    max: 40,
    operators: [
      'lessThanOrEqual',
      'greaterThanOrEqual',
      'equals',
      'lessThan',
      'greaterThan',
    ],
  },
  {
    id: 'dueDate',
    label: 'Due date',
    type: 'date',
    operators: ['before', 'after', 'on'],
  },
] as const)
type Fields = typeof fields
type ReportExpression = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
type ChoiceSlot = GhostQueryValueSlotPropsFor<Fields, 'status' | 'priority'>

type Status = 'open' | 'inProgress' | 'closed'
type Priority = 'urgent' | 'high' | 'normal' | 'low'

interface Issue {
  key: string
  title: string
  status: Status
  priority: Priority
  overdue: boolean
  estimate: number
  dueDate: string
}

const issues: readonly Issue[] = [
  {
    key: 'TW-201',
    title: 'Offline sync drops the last edit',
    status: 'open',
    priority: 'urgent',
    overdue: true,
    estimate: 5,
    dueDate: '2026-12-03',
  },
  {
    key: 'TW-202',
    title: 'Crash when rotating the photo editor',
    status: 'open',
    priority: 'high',
    overdue: false,
    estimate: 3,
    dueDate: '2026-12-18',
  },
  {
    key: 'TW-203',
    title: 'Push badge never clears after reading',
    status: 'inProgress',
    priority: 'high',
    overdue: true,
    estimate: 2,
    dueDate: '2026-11-30',
  },
  {
    key: 'TW-204',
    title: 'Settings rows lack contrast in dark mode',
    status: 'open',
    priority: 'low',
    overdue: false,
    estimate: 1,
    dueDate: '2027-01-15',
  },
  {
    key: 'TW-205',
    title: 'Sign-in loops after a password reset',
    status: 'open',
    priority: 'urgent',
    overdue: false,
    estimate: 8,
    dueDate: '2026-12-09',
  },
  {
    key: 'TW-206',
    title: 'Search ignores accented letters',
    status: 'closed',
    priority: 'normal',
    overdue: false,
    estimate: 2,
    dueDate: '2026-11-20',
  },
]

// Status is not Closed AND Estimate ≤ 5 AND Due before 2026-12-31
// AND (Priority is Urgent OR Overdue is Yes OR Title contains "crash").
const releaseBlockers = {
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
        operator: 'isNot',
        value: 'closed',
      },
      {
        kind: 'rule',
        id: 'r-estimate',
        field: 'estimate',
        operator: 'lessThanOrEqual',
        value: 5,
      },
      {
        kind: 'rule',
        id: 'r-due',
        field: 'dueDate',
        operator: 'before',
        value: '2026-12-31',
      },
      {
        kind: 'group',
        id: 'g-urgent',
        combinator: 'or',
        not: false,
        children: [
          {
            kind: 'rule',
            id: 'r-priority',
            field: 'priority',
            operator: 'is',
            value: 'urgent',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
          {
            kind: 'rule',
            id: 'r-title',
            field: 'title',
            operator: 'contains',
            value: 'crash',
          },
        ],
      },
    ],
  },
}

/* ---------------------------------------------------------------------------
 * Example code, not a GhostVue API: a local matcher for this example's
 * operators, following the guide's matching rules. Text compares
 * case-insensitively; ISO dates compare as calendar dates.
 * ------------------------------------------------------------------------- */

function matchGroup(
  group: GhostQueryDeepReadonly<GhostQueryGroup<Fields>>,
  issue: Issue,
): boolean {
  const results = group.children.map((child) =>
    child.kind === 'group' ? matchGroup(child, issue) : matchRule(child, issue),
  )
  // An empty root matches every issue, whatever its combinator.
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
  const text = (value: unknown) =>
    typeof value === 'string' ? value.toLowerCase() : ''
  switch (rule.operator) {
    case 'is':
    case 'on':
      return actual === rule.value
    case 'isNot':
      return actual !== rule.value
    case 'contains':
      return text(actual).includes(text(rule.value))
    case 'notContains':
      return !text(actual).includes(text(rule.value))
    case 'startsWith':
      return text(actual).startsWith(text(rule.value))
    case 'equals':
      return typeof rule.value === 'string'
        ? text(actual) === text(rule.value)
        : actual === rule.value
    case 'before':
      return typeof actual === 'string' && actual < rule.value
    case 'after':
      return typeof actual === 'string' && actual > rule.value
    case 'lessThan':
      return typeof actual === 'number' && actual < rule.value
    case 'lessThanOrEqual':
      return typeof actual === 'number' && actual <= rule.value
    case 'greaterThan':
      return typeof actual === 'number' && actual > rule.value
    case 'greaterThanOrEqual':
      return typeof actual === 'number' && actual >= rule.value
    default:
      // Operators this schema does not offer never match.
      return false
  }
}

/* ---------------------------------------------------------------------------
 * Applied results. Only a successful Apply replaces them, so the table keeps
 * showing the last applied filter while the draft changes.
 * ------------------------------------------------------------------------- */

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const results = shallowRef<{
  revision: number
  rows: readonly Issue[]
} | null>(null)
const savedMessage = ref('')
let savedCount = 0

function showResults(expression: ReportExpression, revision: number): void {
  results.value = {
    revision,
    rows: issues.filter((issue) => matchGroup(expression.root, issue)),
  }
}

function onApply({ expression, revision }: GhostQueryApplyEvent<Fields>) {
  showResults(expression, revision)
}

// `apply-default` applies the saved filter at revision 1 without an event.
onMounted(() => {
  const current = builder.value
  if (current?.applied) showResults(current.applied, current.revision)
})

/* Save stores the applied filter, never the draft. An app would persist it. */
function save(applied: ReportExpression | null): void {
  if (!applied) return
  savedCount += 1
  savedMessage.value = `Saved the applied filter as “Report filter ${String(savedCount)}”.`
}

const statusLabels: Record<Status, string> = {
  open: 'Open',
  inProgress: 'In progress',
  closed: 'Closed',
}
const statusTones = {
  open: 'accent',
  inProgress: 'warning',
  closed: 'neutral',
} as const
const priorityLabels: Record<Priority, string> = {
  urgent: 'Urgent',
  high: 'High',
  normal: 'Normal',
  low: 'Low',
}
const priorityTones = {
  urgent: 'danger',
  high: 'warning',
  normal: 'neutral',
  low: 'neutral',
} as const

function resultSummary(): string {
  if (!results.value) return ''
  const count = results.value.rows.length
  const matches =
    count === 1 ? '1 issue matches' : `${String(count)} issues match`
  return `Revision ${String(results.value.revision)}: ${matches}.`
}

/* ---------------------------------------------------------------------------
 * Themed value editors. Each binds the slot's control props: the `id` a
 * failed Apply focuses, the visible "Value" label and, while an issue is
 * shown, `aria-invalid` and the issue's description. A cleared control
 * removes the value instead of storing "" or 0.
 * ------------------------------------------------------------------------- */

function onChoice(slot: ChoiceSlot, picked: string | undefined): void {
  // Look the option up so only this field's own values are proposed.
  slot.setValue(
    slot.field.options.find((option) => option.value === picked)?.value,
  )
}

function yesNo(value: unknown): string | undefined {
  if (value === true) return 'yes'
  if (value === false) return 'no'
  return undefined
}

function toPickerDate(value: unknown): CalendarDate | null {
  if (typeof value !== 'string') return null
  try {
    return parseDate(value)
  } catch {
    // A restored value that is not a date shows as empty until replaced.
    return null
  }
}

function fromPickerDate(value: GhostDatePickerValue): string | undefined {
  return value instanceof CalendarDate ? value.toString() : undefined
}

/** The picker's own error explains uncommitted text; '' uses the builder's message. */
function pendingMessage(
  pending: boolean,
  errors: readonly GhostDatePickerError[],
): string | null {
  if (!pending) return null
  return (
    errors.find((error) => error.code !== 'external-invalid')?.message ?? ''
  )
}

/*
 * Date picker slot state is only readable while rendering, and a render must
 * not call setPending. This renderless child watches the picker's pending
 * text and reports it, so Apply is blocked while a half-typed date is not in
 * the draft. It sends `null` on unmount only after it sent a message.
 */
const ReportPending = defineComponent({
  props: {
    message: { type: String as PropType<string | null>, default: null },
    report: {
      type: Function as PropType<(message: string | null) => void>,
      required: true,
    },
  },
  setup(props) {
    let sent = false
    watch(
      () => props.message,
      (message) => {
        if (message === null && !sent) return
        sent = message !== null
        props.report(message)
      },
      { immediate: true },
    )
    onBeforeUnmount(() => {
      if (sent) props.report(null)
    })
    return () => null
  },
})

// A fixed "today" keeps the calendar the same on every visit.
const today = new CalendarDate(2026, 12, 6)
</script>

<template>
  <div class="qb-report qb-themed ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-report-heading">
      <template #header>
        <div class="qb-report__header">
          <h2 id="qb-report-heading" class="qb-report__title">
            Release blockers
          </h2>
          <span class="qb-report__meta">Tidewater mobile · 0.9 release</span>
        </div>
      </template>
      <!-- Enter in a text or number value submits the form, which applies. -->
      <form @submit.prevent="builder?.apply()">
        <GhostQueryBuilder
          ref="builder"
          aria-labelledby="qb-report-heading"
          :fields="fields"
          :default-expression="releaseBlockers"
          apply-default
          @apply="onApply"
        >
          <template #value="slot">
            <GhostSelect
              v-if="slot.fieldId === 'status' || slot.fieldId === 'priority'"
              :model-value="
                typeof slot.value === 'string' ? slot.value : undefined
              "
              :disabled="slot.controlProps.disabled"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              placeholder="Choose a value"
              @update:model-value="onChoice(slot, $event)"
            >
              <GhostSelectTrigger
                :id="slot.controlProps.id"
                :aria-labelledby="slot.controlProps['aria-labelledby']"
                :aria-describedby="slot.controlProps['aria-describedby']"
                block
              >
                <GhostSelectValue />
              </GhostSelectTrigger>
              <GhostSelectContent :offset="6">
                <GhostSelectOption
                  v-for="option in slot.field.options"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </GhostSelectOption>
              </GhostSelectContent>
            </GhostSelect>
            <!-- Yes and No as a select: a new condition has no answer until one is picked. -->
            <GhostSelect
              v-else-if="slot.fieldId === 'overdue'"
              :model-value="yesNo(slot.value)"
              :disabled="slot.controlProps.disabled"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              placeholder="Yes or no"
              @update:model-value="
                slot.setValue(
                  $event === 'yes' ? true : $event === 'no' ? false : undefined,
                )
              "
            >
              <GhostSelectTrigger
                :id="slot.controlProps.id"
                :aria-labelledby="slot.controlProps['aria-labelledby']"
                :aria-describedby="slot.controlProps['aria-describedby']"
                block
              >
                <GhostSelectValue />
              </GhostSelectTrigger>
              <GhostSelectContent :offset="6">
                <GhostSelectOption value="yes">Yes</GhostSelectOption>
                <GhostSelectOption value="no">No</GhostSelectOption>
              </GhostSelectContent>
            </GhostSelect>
            <GhostInput
              v-else-if="slot.fieldId === 'title'"
              v-bind="slot.controlProps"
              :model-value="typeof slot.value === 'string' ? slot.value : ''"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              block
              @update:model-value="slot.setValue($event || undefined)"
            />
            <GhostNumberInput
              v-else-if="slot.fieldId === 'estimate'"
              v-bind="slot.controlProps"
              :model-value="typeof slot.value === 'number' ? slot.value : null"
              :min="slot.field.min"
              :max="slot.field.max"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              block
              decrement-label="Decrease estimate"
              increment-label="Increase estimate"
              @update:model-value="slot.setValue($event ?? undefined)"
            />
            <GhostDatePicker
              v-else-if="slot.fieldId === 'dueDate'"
              v-slot="{ pending, errors }"
              :model-value="toPickerDate(slot.value)"
              :disabled="slot.controlProps.disabled"
              :invalid="slot.controlProps['aria-invalid'] === 'true'"
              :today="today"
              @update:model-value="slot.setValue(fromPickerDate($event))"
            >
              <span class="qb-report__date">
                <GhostDatePickerInput
                  :id="slot.controlProps.id"
                  :aria-labelledby="slot.controlProps['aria-labelledby']"
                  :aria-describedby="slot.controlProps['aria-describedby']"
                />
                <GhostDatePickerTrigger />
              </span>
              <GhostDatePickerContent />
              <ReportPending
                :message="pendingMessage(pending, errors)"
                :report="slot.setPending"
              />
            </GhostDatePicker>
          </template>

          <template #actions="{ reset, dirty, applied, appliedIssues }">
            <div class="qb-report__toolbar">
              <GhostButton type="submit">Apply filter</GhostButton>
              <!-- Save stores what is applied, so it says so while the draft differs. -->
              <GhostButton
                variant="outline"
                tone="neutral"
                :disabled="applied === null || appliedIssues.length > 0"
                @click="save(applied)"
              >
                {{ dirty ? 'Save applied filter' : 'Save filter' }}
              </GhostButton>
              <GhostButton
                variant="ghost"
                tone="neutral"
                :disabled="!dirty"
                @click="reset()"
              >
                Reset
              </GhostButton>
              <GhostBadge v-if="dirty" tone="warning" variant="soft">
                Unapplied changes
              </GhostBadge>
            </div>
            <p class="qb-report__note" role="status">{{ savedMessage }}</p>
          </template>
        </GhostQueryBuilder>
      </form>
    </GhostCard>

    <GhostCard as="section" aria-labelledby="qb-report-results-heading">
      <template #header>
        <div class="qb-report__header">
          <h3 id="qb-report-results-heading" class="qb-report__title">
            Matching issues
          </h3>
          <p class="qb-report__note" role="status">{{ resultSummary() }}</p>
        </div>
      </template>
      <GhostTable
        v-if="results"
        contain-horizontal
        scroll-label="Matching issues table"
      >
        <GhostTableHead>
          <GhostTableRow>
            <GhostTableHeaderCell scope="col">Issue</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Title</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Status</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Priority</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Due</GhostTableHeaderCell>
          </GhostTableRow>
        </GhostTableHead>
        <GhostTableBody>
          <GhostTableRow v-for="issue in results.rows" :key="issue.key">
            <GhostTableHeaderCell scope="row" class="qb-report__key">
              {{ issue.key }}
            </GhostTableHeaderCell>
            <GhostTableCell>{{ issue.title }}</GhostTableCell>
            <GhostTableCell>
              <GhostBadge :tone="statusTones[issue.status]" variant="soft">
                {{ statusLabels[issue.status] }}
              </GhostBadge>
            </GhostTableCell>
            <GhostTableCell>
              <GhostBadge :tone="priorityTones[issue.priority]" variant="soft">
                {{ priorityLabels[issue.priority] }}
              </GhostBadge>
            </GhostTableCell>
            <GhostTableCell>
              {{ issue.dueDate }}{{ issue.overdue ? ' · Overdue' : '' }}
            </GhostTableCell>
          </GhostTableRow>
          <GhostTableRow v-if="results.rows.length === 0">
            <GhostTableCell colspan="5"
              >No issues match this filter.</GhostTableCell
            >
          </GhostTableRow>
        </GhostTableBody>
      </GhostTable>
    </GhostCard>
  </div>
</template>

<style>
/* Page layout: the filter card above the results card. */
.qb-report {
  display: grid;
  gap: var(--ghost-space-stack-md);
  /* minmax(0, …) lets long content wrap instead of widening the column. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 56rem;
}

.qb-report__header {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

/* Native text picks up docs prose styles, so each element resets its own. */
.qb-report__title {
  border: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.qb-report__meta,
.qb-report__note {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.qb-report__note:empty {
  display: none;
}

.qb-report__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.qb-report__key {
  white-space: nowrap;
}

.qb-report__date {
  display: flex;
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
