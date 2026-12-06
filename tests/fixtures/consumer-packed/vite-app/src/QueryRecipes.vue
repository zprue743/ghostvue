<script setup>
/*
 * 0.5.0 query builder, consumed from the packed tarballs through public
 * imports only. GhostQueryBuilder is headless, so it comes from
 * `@ghostvue/vue`.
 *
 * The app side mirrors the documented issue-triage recipe in miniature: the
 * app owns the field schema, runs the query against its own rows on each
 * `apply`, and stores saved filters as JSON strings. Search is synchronous so
 * `mount.mjs` can read results right after an Apply. Every field type has one
 * field, and Assignee uses a custom editor through the `value` slot.
 */
import { reactive, ref, shallowRef, useTemplateRef } from 'vue'

import { defineQueryFields, GhostQueryBuilder } from '@ghostvue/vue'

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
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'estimate', label: 'Estimate', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  { id: 'title', label: 'Title', type: 'text' },
  // The `value` slot below renders a person picker for this key.
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  // Replaced by Overdue. Kept so saved filters that use it can be repaired.
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
])

const issues = [
  {
    id: 'GV-1',
    status: 'open',
    overdue: false,
    estimate: 2,
    dueDate: '2026-12-20',
    title: 'Export drops rows',
    assignee: 'ana',
  },
  {
    id: 'GV-2',
    status: 'open',
    overdue: true,
    estimate: 5,
    dueDate: '2026-11-28',
    title: 'Focus lost after Escape',
    assignee: 'ben',
  },
  {
    id: 'GV-3',
    status: 'closed',
    overdue: true,
    estimate: 1,
    dueDate: '2026-11-30',
    title: 'Crash on empty filter',
    assignee: 'ana',
  },
  {
    id: 'GV-4',
    status: 'open',
    overdue: false,
    estimate: 8,
    dueDate: '2027-01-15',
    title: 'Table border contrast',
    assignee: 'cy',
  },
]

// App code, not a GhostVue API: GhostVue ships no row evaluator. This covers
// the operators the fixture uses, with the documented reference semantics.
function matchGroup(group, issue) {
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

function matchRule(rule, issue) {
  const actual = issue[rule.field]
  const missing = actual === undefined || actual === null
  if (rule.operator === 'isMissing') return missing
  if (rule.operator === 'isPresent') return !missing
  if (missing) return false
  switch (rule.operator) {
    case 'is':
    case 'on':
      return actual === rule.value
    case 'isNot':
      return actual !== rule.value
    case 'equals':
      return typeof rule.value === 'string'
        ? String(actual).toLowerCase() === rule.value.toLowerCase()
        : actual === rule.value
    case 'greaterThan':
      return actual > rule.value
    case 'lessThan':
      return actual < rule.value
    case 'before':
      return actual < rule.value
    case 'after':
      return actual > rule.value
    default:
      throw new Error(`QueryRecipes has no matcher for ${rule.operator}`)
  }
}

const builder = useTemplateRef('builder')
const results = shallowRef(null)
const message = ref('')
const saved = ref('')

function onApply({ expression, revision }) {
  const ids = issues
    .filter((issue) => matchGroup(expression.root, issue))
    .map((issue) => issue.id)
  results.value = { revision, ids }
}

function save(applied) {
  if (!applied) return
  saved.value = JSON.stringify(applied)
  message.value = 'Saved the applied filter.'
}

function open(json) {
  // Saved JSON is untrusted input: unreadable text and a malformed expression
  // (which restore() rejects without changing anything) end the same way.
  let input
  try {
    input = JSON.parse(json)
  } catch {
    message.value = 'The saved filter cannot be opened.'
    return
  }
  const result = builder.value?.restore(input, { apply: true })
  if (!result?.ok) message.value = 'The saved filter cannot be opened.'
  else if (result.applied) message.value = 'Opened the saved filter.'
  else message.value = 'The saved filter needs repair before it applies.'
}

// Saved before Severity was retired: open issues that are critical.
const legacy = JSON.stringify({
  version: 1,
  root: {
    kind: 'group',
    id: 'root',
    combinator: 'and',
    not: false,
    children: [
      {
        kind: 'rule',
        id: 'r-open',
        field: 'status',
        operator: 'is',
        value: 'open',
      },
      {
        kind: 'rule',
        id: 'r-sev',
        field: 'severity',
        operator: 'is',
        value: 'critical',
      },
    ],
  },
})

/*
 * Person picker for Assignee. It commits only a known person and reports
 * other text with setPending, so Apply cannot silently use the previous value.
 * The typed text is kept per rule so a re-render never replaces it.
 */
const people = ['ana', 'ben', 'cy']
const typed = reactive(new Map())

function personText(slot) {
  return (
    typed.get(slot.rule.id) ??
    (typeof slot.value === 'string' ? slot.value : '')
  )
}

function onPersonInput(slot, event) {
  const raw = event.target.value
  const text = raw.trim().toLowerCase()
  if (people.includes(text)) {
    typed.delete(slot.rule.id)
    slot.setPending(null)
    slot.setValue(text)
  } else {
    typed.set(slot.rule.id, raw)
    slot.setPending(`Pick one of: ${people.join(', ')}.`)
  }
}
</script>

<template>
  <section data-smoke="qb-host" aria-labelledby="qb-heading">
    <h2 id="qb-heading">Issue filter</h2>
    <GhostQueryBuilder
      ref="builder"
      aria-labelledby="qb-heading"
      :fields="fields"
      @apply="onApply"
    >
      <template #value="slot">
        <input
          v-if="slot.fieldId === 'assignee'"
          v-bind="slot.controlProps"
          data-smoke="qb-person"
          autocomplete="off"
          :value="personText(slot)"
          @input="onPersonInput(slot, $event)"
          @vue:unmounted="typed.delete(slot.rule.id)"
        />
        <component :is="slot.DefaultEditor" v-else />
      </template>
      <template #actions="{ apply, clear, applied, dirty, revision }">
        <button type="button" data-smoke="qb-apply" @click="apply()">
          Apply
        </button>
        <button type="button" data-smoke="qb-clear" @click="clear()">
          Clear
        </button>
        <button type="button" data-smoke="qb-save" @click="save(applied)">
          Save
        </button>
        <output data-smoke="qb-state">{{
          JSON.stringify({ revision, dirty })
        }}</output>
        <output data-smoke="qb-applied">{{ JSON.stringify(applied) }}</output>
      </template>
    </GhostQueryBuilder>
    <button type="button" data-smoke="qb-open-saved" @click="open(saved)">
      Open saved
    </button>
    <button type="button" data-smoke="qb-open-legacy" @click="open(legacy)">
      Open last quarter's filter
    </button>
    <p role="status" data-smoke="qb-message">{{ message }}</p>
    <output data-smoke="qb-results">{{ JSON.stringify(results) }}</output>
  </section>
</template>
