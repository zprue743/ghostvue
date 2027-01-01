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
  GhostInputGroup,
  GhostNumberInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTable,
  GhostTableBody,
  GhostTableCell,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  parseDate,
  type GhostDatePickerError,
  type GhostDatePickerValue,
} from '@ghostvue/themes'
import {
  defineQueryFields,
  GhostQueryBuilder,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryGroup,
  type GhostQueryRule,
  type GhostQueryValueSlotProps,
} from '@ghostvue/vue'

/*
 * A themed release-blocker report for the Tideline platform team. The
 * builder is the headless GhostQueryBuilder: @ghostvue/themes has no query
 * builder recipe yet. Every value editor is a themed part rendered in the
 * `value` slot, and the toolbar and results are themed parts. Inside
 * `.ghost-themed-scope` the builder's own Field and Operator selects, Add and
 * Remove buttons, radios and NOT checkbox pick up their recipes, so the CSS
 * at the end of this file only lays the builder out.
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
  {
    id: 'customerReported',
    label: 'Customer reported',
    type: 'boolean',
    operators: ['is'],
  },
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
type ChoiceSlot = Extract<
  GhostQueryValueSlotProps<Fields>,
  { fieldId: 'status' | 'priority' }
>

type Status = 'open' | 'inProgress' | 'closed'
type Priority = 'urgent' | 'high' | 'normal' | 'low'

interface Issue {
  key: string
  title: string
  status: Status
  priority: Priority
  customerReported: boolean
  estimate: number
  dueDate: string
}

const issues: readonly Issue[] = [
  {
    key: 'TL-201',
    title: 'Rollback skips the last config change',
    status: 'open',
    priority: 'urgent',
    customerReported: true,
    estimate: 5,
    dueDate: '2026-12-03',
  },
  {
    key: 'TL-202',
    title: 'Deploy log viewer crashes on long builds',
    status: 'open',
    priority: 'high',
    customerReported: false,
    estimate: 3,
    dueDate: '2026-12-18',
  },
  {
    key: 'TL-203',
    title: 'Usage alerts never clear after failover',
    status: 'inProgress',
    priority: 'high',
    customerReported: true,
    estimate: 2,
    dueDate: '2026-11-30',
  },
  {
    key: 'TL-204',
    title: 'Status badges lack contrast in dark mode',
    status: 'open',
    priority: 'low',
    customerReported: false,
    estimate: 1,
    dueDate: '2027-01-15',
  },
  {
    key: 'TL-205',
    title: 'Sign-in loops after a password reset',
    status: 'open',
    priority: 'urgent',
    customerReported: false,
    estimate: 8,
    dueDate: '2026-12-09',
  },
  {
    key: 'TL-206',
    title: 'Search ignores accented workspace names',
    status: 'closed',
    priority: 'normal',
    customerReported: false,
    estimate: 2,
    dueDate: '2026-11-20',
  },
]

// Status is not Closed AND Estimate ≤ 5 AND Due before 2026-12-31
// AND (Priority is Urgent OR Customer reported is Yes OR Title contains "crash").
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
            id: 'r-reported',
            field: 'customerReported',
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
  // Look the option up so only this field's own values are proposed. The two
  // fields have different values, so each branch has its own type.
  if (slot.fieldId === 'status') {
    slot.setValue(slot.field.options.find((o) => o.value === picked)?.value)
  } else {
    slot.setValue(slot.field.options.find((o) => o.value === picked)?.value)
  }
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
  <div class="qb-report ghost-themed-scope">
    <GhostCard as="section" aria-labelledby="qb-report-heading">
      <template #header>
        <div class="qb-report__header">
          <h2 id="qb-report-heading" class="qb-report__title">
            Release blockers
          </h2>
          <span class="qb-report__meta"
            >Tideline platform · December release</span
          >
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
              <GhostSelectContent>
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
              v-else-if="slot.fieldId === 'customerReported'"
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
              <GhostSelectContent>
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
              <GhostInputGroup :id="slot.controlProps.id" v-slot="control">
                <GhostDatePickerInput
                  v-bind="control"
                  :aria-labelledby="slot.controlProps['aria-labelledby']"
                  :aria-describedby="slot.controlProps['aria-describedby']"
                />
                <GhostDatePickerTrigger />
              </GhostInputGroup>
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
            <GhostTableCell>
              <span class="qb-report__issue">
                {{ issue.title }}
                <GhostBadge
                  v-if="issue.customerReported"
                  tone="accent"
                  variant="outline"
                >
                  Customer reported
                </GhostBadge>
              </span>
            </GhostTableCell>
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
            <GhostTableCell>{{ issue.dueDate }}</GhostTableCell>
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

/* Title with its Customer reported badge, wrapping under it when narrow. */
.qb-report__issue {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-sm);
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
