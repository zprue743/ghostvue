<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef, useTemplateRef } from 'vue'

import {
  defineQueryFields,
  GhostQueryBuilder,
  GhostVisuallyHidden,
  useGhostDataTableServerRequest,
  type GhostQueryApplyEvent,
  type GhostQueryBuilderExposed,
  type GhostQueryBuilderMessages,
  type GhostQueryDeepReadonly,
  type GhostQueryExpression,
  type GhostQueryGroup,
  type GhostQueryRule,
  type GhostQueryValueSlotPropsFor,
} from '@ghostvue/vue'

const fields = defineQueryFields([
  {
    id: 'status',
    label: 'Status',
    type: 'choice',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ],
  },
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'high', label: 'High' },
      { value: 'normal', label: 'Normal' },
      { value: 'low', label: 'Low' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'archived', label: 'Archived', type: 'boolean' },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'text',
    // The `value` slot below renders a person picker for this key.
    editor: 'person',
    operators: [
      'equals',
      'notEquals',
      'isEmpty',
      'isNotEmpty',
      'isMissing',
      'isPresent',
    ],
  },
  { id: 'estimate', label: 'Estimate (days)', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  // Replaced by Priority. Kept so saved filters that use it can be repaired.
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)
type Fields = typeof fields
type TriageExpression = GhostQueryDeepReadonly<GhostQueryExpression<Fields>>

// The default NOT label says "records"; this builder filters issues.
const messages = {
  notLabel: 'NOT: exclude issues that match this group',
} satisfies Partial<GhostQueryBuilderMessages>

/** Returns the ids of the issues that match, like a search endpoint. */
type SearchIssues = (expression: TriageExpression) => Promise<string[]>

const props = defineProps<{
  /** Search call. Defaults to the in-memory demo search below. */
  searchIssues?: SearchIssues
}>()

interface Issue {
  id: string
  title: string
  status: 'open' | 'closed'
  // Absent or `null` is a missing value; `''`, `0` and `false` are values.
  priority?: 'high' | 'normal' | 'low'
  overdue: boolean
  archived?: boolean
  assignee: string | null
  estimate: number | null
  dueDate?: string
}

const issues: readonly Issue[] = [
  {
    id: 'GV-101',
    title: 'Export drops the last invoice row',
    status: 'open',
    priority: 'high',
    overdue: false,
    archived: false,
    assignee: 'ana',
    estimate: 0,
    dueDate: '2026-12-20',
  },
  {
    id: 'GV-102',
    title: 'Date picker loses focus after Escape',
    status: 'open',
    priority: 'normal',
    overdue: true,
    assignee: '',
    estimate: 3,
    dueDate: '2026-11-28',
  },
  {
    id: 'GV-103',
    title: 'Crash when a saved filter is empty',
    status: 'closed',
    priority: 'high',
    overdue: true,
    archived: true,
    assignee: 'ben',
    estimate: null,
    dueDate: '2026-11-30',
  },
  {
    id: 'GV-104',
    title: 'Dark theme border contrast on tables',
    status: 'open',
    priority: 'low',
    overdue: false,
    archived: false,
    assignee: null,
    estimate: 5,
  },
  {
    id: 'GV-105',
    title: 'Pagination announces the wrong page count',
    status: 'open',
    overdue: false,
    archived: false,
    assignee: 'cy',
    estimate: 2,
    dueDate: '2026-12-10',
  },
]

/* ---------------------------------------------------------------------------
 * Example code, not a GhostVue API. GhostVue ships no row evaluator: this
 * local matcher implements the documented reference semantics for this
 * example's fields, so it agrees with a server translation of the same
 * expression. Text compares case-insensitively.
 * ------------------------------------------------------------------------- */

function matchGroup(
  group: GhostQueryDeepReadonly<GhostQueryGroup<Fields>>,
  issue: Issue,
): boolean {
  const results = group.children.map((child) =>
    child.kind === 'group' ? matchGroup(child, issue) : matchRule(child, issue),
  )
  // An empty group (only the root can be one) matches every issue whatever
  // its combinator; `some` alone would match nothing for an empty OR root.
  // NOT is the exact complement.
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
  const actual: unknown = issue[rule.field]
  const missing = actual === undefined || actual === null
  if (rule.operator === 'isMissing') return missing
  if (rule.operator === 'isPresent') return !missing
  // A missing value never matches a comparison, including negative ones.
  if (missing) return false
  const text = (value: unknown): string =>
    typeof value === 'string' ? value.toLowerCase() : ''
  switch (rule.operator) {
    case 'isEmpty':
      return actual === ''
    case 'isNotEmpty':
      return typeof actual === 'string' && actual !== ''
    case 'is':
    case 'on':
      return actual === rule.value
    case 'isNot':
      return actual !== rule.value
    case 'isAnyOf':
      return rule.value.some((value) => value === actual)
    case 'isNoneOf':
      return !rule.value.some((value) => value === actual)
    case 'equals':
      return typeof rule.value === 'string'
        ? text(actual) === text(rule.value)
        : actual === rule.value
    case 'notEquals':
      return typeof rule.value === 'string'
        ? text(actual) !== text(rule.value)
        : actual !== rule.value
    // ISO dates compare as calendar dates when compared as strings.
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
    // Both ends are included.
    case 'between':
      if ('start' in rule.value) {
        return (
          typeof actual === 'string' &&
          actual >= rule.value.start &&
          actual <= rule.value.end
        )
      }
      return (
        typeof actual === 'number' &&
        actual >= rule.value.min &&
        actual <= rule.value.max
      )
  }
}

function countRules(group: GhostQueryDeepReadonly<GhostQueryGroup<Fields>>) {
  let count = 0
  for (const child of group.children) {
    count += child.kind === 'group' ? countRules(child) : 1
  }
  return count
}

/*
 * Demo search. It answers slower for longer filters, the way a real search
 * can, so applying a long filter and then a shorter one quickly resolves the
 * two requests out of order.
 */
const BASE_LATENCY_MS = 200
const LATENCY_PER_CONDITION_MS = 300

function searchDemoIssues(expression: TriageExpression): Promise<string[]> {
  const ids = issues
    .filter((issue) => matchGroup(expression.root, issue))
    .map((issue) => issue.id)
  const latency =
    BASE_LATENCY_MS + LATENCY_PER_CONDITION_MS * countRules(expression.root)
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(ids)
    }, latency)
  })
}

/* ---------------------------------------------------------------------------
 * Results. Each successful Apply (including opening a saved filter) starts a
 * search tagged with its revision. Only the newest revision may write the
 * results, so a slow, older search can never replace newer rows.
 * ------------------------------------------------------------------------- */

const builder = useTemplateRef<GhostQueryBuilderExposed<Fields>>('builder')
const request = useGhostDataTableServerRequest()
const results = shallowRef<{ revision: number; ids: string[] } | null>(null)
const loadingRevision = ref<number | null>(null)
const failed = ref(false)
// The last opened saved filter needs repair, so it is not applied yet.
const needsRepair = ref(false)

async function search(
  expression: TriageExpression,
  revision: number,
): Promise<void> {
  // Synchronously, before any await, so the newest Apply always wins.
  request.begin(revision)
  loadingRevision.value = revision
  try {
    const ids = await (props.searchIssues ?? searchDemoIssues)(expression)
    if (!request.isLatest(revision)) return // a newer Apply superseded it
    results.value = { revision, ids }
    failed.value = false
  } catch {
    if (request.isLatest(revision)) failed.value = true
  } finally {
    if (request.isLatest(revision)) loadingRevision.value = null
  }
}

function onApply({ expression, revision }: GhostQueryApplyEvent<Fields>) {
  needsRepair.value = false
  void search(expression, revision)
}

/** Reset returns the draft to the applied filter, so nothing needs repair. */
function resetDraft(reset: () => void): void {
  reset()
  needsRepair.value = false
}

/*
 * `apply-default` makes the default filter the applied expression at
 * revision 1 without an `apply` event, so the first search starts here.
 */
onMounted(() => {
  const current = builder.value
  if (current?.applied) void search(current.applied, current.revision)
})

function rows(): readonly Issue[] {
  if (!results.value) return []
  const ids = new Set(results.value.ids)
  return issues.filter((issue) => ids.has(issue.id))
}

function resultsSummary(): string {
  if (loadingRevision.value !== null) {
    return `Loading results for revision ${String(loadingRevision.value)}…`
  }
  if (failed.value) return 'Results could not be loaded. Apply to try again.'
  if (!results.value) return ''
  const count = results.value.ids.length
  const matches =
    count === 1 ? '1 issue matches' : `${String(count)} issues match`
  const summary = `Revision ${String(results.value.revision)}: ${matches}.`
  // A saved filter that needs repair was not applied: say whose rows these are.
  return needsRepair.value
    ? `${summary} These are the previous filter's results until the opened one is repaired and applied.`
    : summary
}

/* ---------------------------------------------------------------------------
 * Saved filters. Save is separate from Apply and stores the applied
 * expression, never the draft, so a saved filter always passed validation
 * and matches the results on screen. An app would persist the JSON string.
 * ------------------------------------------------------------------------- */

interface SavedFilter {
  id: number
  name: string
  json: string
}

const urgent = {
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
            value: 'high',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
        ],
      },
    ],
  },
}

// Open AND NOT (Archived is Yes OR Assignee is empty text).
const tidy = {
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
      {
        kind: 'group',
        id: 'g-hide',
        combinator: 'or',
        not: true,
        children: [
          {
            kind: 'rule',
            id: 'r-archived',
            field: 'archived',
            operator: 'is',
            value: true,
          },
          {
            kind: 'rule',
            id: 'r-unassigned',
            field: 'assignee',
            operator: 'isEmpty',
          },
        ],
      },
    ],
  },
}

// Saved last quarter, before Severity was retired in favour of Priority.
const lastQuarter = {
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
            value: 'high',
          },
          {
            kind: 'rule',
            id: 'r-sev',
            field: 'severity',
            operator: 'is',
            value: 'critical',
          },
          {
            kind: 'rule',
            id: 'r-overdue',
            field: 'overdue',
            operator: 'is',
            value: true,
          },
        ],
      },
    ],
  },
}

const savedFilters = reactive<SavedFilter[]>([
  { id: 1, name: 'Urgent open issues', json: JSON.stringify(urgent) },
  {
    id: 2,
    name: 'Open, hide archived and unassigned',
    json: JSON.stringify(tidy),
  },
  { id: 3, name: 'Last quarter triage', json: JSON.stringify(lastQuarter) },
])
const message = ref('')

function save(applied: TriageExpression | null): void {
  if (!applied) return
  const id = savedFilters.length + 1
  const name = `My filter ${String(id)}`
  savedFilters.push({ id, name, json: JSON.stringify(applied) })
  message.value = `Saved the applied filter as “${name}”.`
}

function open(filter: SavedFilter): void {
  const current = builder.value
  if (!current) return
  // restore() discards unapplied edits, so ask first.
  if (
    current.dirty &&
    !window.confirm(`Discard your unapplied edits and open “${filter.name}”?`)
  ) {
    return
  }
  // Saved JSON is untrusted input. Truncated or corrupted text fails here,
  // before restore() could report it, so both end in the same message.
  let input: unknown
  try {
    input = JSON.parse(filter.json)
  } catch {
    message.value = `“${filter.name}” cannot be opened.`
    return
  }
  // restore() validates the parsed value and changes nothing if it is malformed.
  const result = current.restore(input, { apply: true })
  if (!result.ok) {
    message.value = `“${filter.name}” cannot be opened.`
  } else if (result.applied) {
    message.value = `Opened “${filter.name}”.`
  } else {
    // Nothing was applied: the previous results stay on screen.
    needsRepair.value = true
    message.value = `“${filter.name}” needs repair. Fix or remove the marked conditions, then apply it.`
  }
}

/* ---------------------------------------------------------------------------
 * Custom value editor. The Assignee field (`editor: 'person'`) uses a person
 * picker. It commits only a known person and reports other text with
 * setPending, so Apply cannot silently use the previous value.
 * ------------------------------------------------------------------------- */

const people = ['ana', 'ben', 'cy']

/*
 * Uncommitted text per rule id. The input shows it rather than the draft
 * value, so a re-render never replaces what the user is still typing. The
 * entry lives only as long as the input: the builder remounts editors on a
 * field change, restore, reset and clear.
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

/** The field's option label, so the table and the builder use the same words. */
function optionLabel(fieldId: 'status' | 'priority', value?: string) {
  const field = fields.find((candidate) => candidate.id === fieldId)
  const option =
    field?.type === 'choice'
      ? field.options.find((candidate) => candidate.value === value)
      : undefined
  return option?.label ?? display(value)
}

function display(value: string | number | boolean | null | undefined) {
  if (value === undefined || value === null) return '—'
  if (value === '') return 'Unassigned'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}
</script>

<template>
  <div class="qb-triage">
    <!-- Enter in a text or number value submits the form, which applies. -->
    <form class="qb-triage__filter" @submit.prevent="builder?.apply()">
      <h2 id="qb-triage-heading">Issue filter</h2>
      <GhostQueryBuilder
        ref="builder"
        aria-labelledby="qb-triage-heading"
        :fields="fields"
        :messages="messages"
        :default-expression="urgent"
        apply-default
        @apply="onApply"
      >
        <!-- A person picker for Assignee, the built-in editor otherwise. -->
        <template #value="slot">
          <input
            v-if="slot.fieldId === 'assignee'"
            v-bind="slot.controlProps"
            class="qb-triage__person"
            list="qb-triage-people"
            autocomplete="off"
            :value="personText(slot)"
            @input="onPersonInput(slot, $event)"
            @vue:unmounted="typed.delete(slot.rule.id)"
          />
          <component :is="slot.DefaultEditor" v-else />
        </template>
        <template #actions="{ reset, dirty, applied, appliedIssues }">
          <div class="qb-triage__actions">
            <button type="submit">Apply filter</button>
            <button type="button" :disabled="!dirty" @click="resetDraft(reset)">
              Reset
            </button>
            <!-- Save stores what is applied, so it says so while the draft differs. -->
            <button
              type="button"
              :disabled="applied === null || appliedIssues.length > 0"
              @click="save(applied)"
            >
              {{ dirty ? 'Save applied filter' : 'Save filter' }}
            </button>
          </div>
          <p v-if="appliedIssues.length > 0" class="qb-triage__note">
            This filter uses fields that changed. Repair and apply it to refresh
            results.
          </p>
        </template>
      </GhostQueryBuilder>
      <datalist id="qb-triage-people">
        <option v-for="person in people" :key="person" :value="person" />
      </datalist>
    </form>

    <section aria-labelledby="qb-triage-saved-heading">
      <h3 id="qb-triage-saved-heading">Saved filters</h3>
      <ul class="qb-triage__saved">
        <li v-for="filter in savedFilters" :key="filter.id">
          <span>{{ filter.name }}</span>
          <button type="button" @click="open(filter)">
            Open<GhostVisuallyHidden> “{{ filter.name }}”</GhostVisuallyHidden>
          </button>
        </li>
      </ul>
      <p class="qb-triage__note" role="status">{{ message }}</p>
    </section>

    <div class="qb-triage__results">
      <h3 id="qb-triage-results-heading">Matching issues</h3>
      <p class="qb-triage__note" role="status">{{ resultsSummary() }}</p>
      <!-- The rows stay while a newer search runs; aria-busy says they may change. -->
      <div
        v-if="results"
        class="qb-triage__scroll"
        role="region"
        aria-labelledby="qb-triage-results-heading"
        :aria-busy="loadingRevision !== null"
        tabindex="0"
      >
        <table class="qb-triage__table">
          <thead>
            <tr>
              <th scope="col">Issue</th>
              <th scope="col">Title</th>
              <th scope="col">Status</th>
              <th scope="col">Priority</th>
              <th scope="col">Overdue</th>
              <th scope="col">Assignee</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="issue in rows()" :key="issue.id">
              <th scope="row">{{ issue.id }}</th>
              <td>{{ issue.title }}</td>
              <td>{{ optionLabel('status', issue.status) }}</td>
              <td>{{ optionLabel('priority', issue.priority) }}</td>
              <td>{{ display(issue.overdue) }}</td>
              <td>{{ display(issue.assignee) }}</td>
            </tr>
            <tr v-if="rows().length === 0">
              <td colspan="6">No issues match this filter.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style>
/*
 * Headless GhostQueryBuilder ships structure and behavior only, so this
 * sample brings minimal layout CSS over the builder's documented data-part
 * hooks, with child combinators because the nested primitives (selects,
 * radios, date pickers) have parts of their own. A select's selected text is
 * also `data-part="value"`, so the rule's own Value cell is
 * `[data-part='rule'] > [data-part='value']`.
 */
.qb-triage {
  display: grid;
  gap: 1rem;
  /* minmax(0, …) lets long content wrap instead of widening the column. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 52rem;
}

.qb-triage h2,
.qb-triage h3,
.qb-triage p {
  margin: 0;
}

.qb-triage section,
.qb-triage__filter,
.qb-triage__results {
  display: grid;
  gap: 0.5rem;
}

.qb-triage [data-part='group'] {
  display: grid;
  gap: 0.5rem;
}

.qb-triage [data-part='group'][data-depth='2'],
.qb-triage [data-part='group'][data-depth='3'] {
  border-inline-start: 2px solid var(--ghost-border-default, GrayText);
  padding-inline-start: 0.75rem;
}

.qb-triage [data-part='group-header'],
.qb-triage [data-part='rule'],
.qb-triage [data-part='combinator'] > [role='radiogroup'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qb-triage [data-part='children'] {
  display: grid;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-triage [data-part='connector'] {
  color: var(--ghost-text-muted, GrayText);
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
}

.qb-triage [data-part='issue'] {
  color: var(--ghost-feedback-danger-fg, #b3261e);
  margin: 0.25rem 0 0;
}

.qb-triage [data-part='rule'] [role='combobox'],
.qb-triage [data-part='rule'] input:not([type='radio'], [type='checkbox']) {
  box-sizing: border-box;
  font: inherit;
  inline-size: min(12rem, 100%);
  min-block-size: 2rem;
}

/* Grid and flex items may shrink below their content, so nothing overflows at phone width. */
.qb-triage [data-part='group'],
.qb-triage [data-part='children'] > li,
.qb-triage [data-part='rule'] > * {
  max-inline-size: 100%;
  min-inline-size: 0;
}

/* The yes/no value is a radio group: keep Yes and No on one line. */
.qb-triage [data-part='rule'] [role='radiogroup'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.qb-triage [data-part='add-rule'],
.qb-triage [data-part='add-group'] {
  justify-self: start;
}

.qb-triage__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.qb-triage__note {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
}

.qb-triage__saved {
  display: grid;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.qb-triage__saved li {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: space-between;
}

/* The results table scrolls inside its own named region at phone width. */
.qb-triage__scroll {
  max-inline-size: 100%;
  overflow-x: auto;
}

.qb-triage__scroll:focus-visible {
  outline: 2px solid var(--ghost-focus-ring, Highlight);
  outline-offset: 2px;
}

.qb-triage__table {
  border-collapse: collapse;
  font-size: 0.875rem;
  inline-size: 100%;
}

.qb-triage__table th,
.qb-triage__table td {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.5rem;
  text-align: start;
  white-space: nowrap;
}

/* The Field, Operator and choice Value popups are portaled to <body>. */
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

/* Date calendars open in a dialog portaled to <body>. */
.ghost-query-builder-calendar {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  color: var(--ghost-surface-fg, CanvasText);
  padding: 0.5rem;
  z-index: 50;
}
</style>
