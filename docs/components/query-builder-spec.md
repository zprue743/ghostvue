---
schemaVersion: 1.0.0
component: GhostQueryBuilder
components:
  - GhostQueryBuilder
packages:
  - '@ghostvue/vue'
specStatus: approved
approval:
  evidence: 'zprue743 approved the public API on 2026-12-04, choosing the recommended option for each of Q1–Q7 (Q7: read-only renders static text with no form controls); recorded in PR #768: https://github.com/zprue743/ghostvue/pull/768. Design approval only; not merge approval of any implementation. zprue743 approved the duplicate and move amendment, with what it leaves out, on 2026-12-27, as written in PR #1321: https://github.com/zprue743/ghostvue/pull/1321. Design approval only. On 2026-12-31 zprue743 approved the lighter builder amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-query-builder.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostQueryBuilder specification

> [!IMPORTANT]
> **Status:** Approved for `0.5.0`. The maintainer approved the public API on
> 2026-12-04 with the recommended option for each of
> [Q1–Q7](#open-architectural-questions); see [Approval](#approval). The
> [implementation gate](#implementation-gate) lists the work that this
> approval releases.

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1111) by @zprue743):
> choices the app loads later, relative dates such as "the last 7 days", and
> rules on a record's list of labels. All three are implemented, and each is
> opt-in per field. See the
> [Query value additions amendment](#query-values-amendment).

> **Amendment (approved 2026-12-27, implemented):** duplicating and moving
> conditions and groups through a slot, and what stays out: turning conditions off,
> collapsing, and adapters. See the
> [Duplicate and move amendment](#query-item-actions-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** labels once per group, two rows on a phone, a quieter Remove. See
> [A lighter builder](#lighter-builder-amendment).

## Purpose and user problems

A team lead triages issues with a filter such as
`Open AND (High priority OR Overdue)`. They build it from fields the
application defines, apply it to see matching issues, save it, and reopen it
later with exactly the same meaning. While they refine the filter, the results
of the last applied filter stay on screen.

`GhostQueryBuilder` is a headless Vue editor for that filter. It edits a tree
of rules and groups, validates the tree on Apply, and emits a structured,
JSON-serializable expression. The application owns the field schema, executes
the expression locally or on a server, shows the results and stores saved
filters.

The component solves these problems:

- **Grouped logic.** Nested AND/OR groups and NOT on a whole group keep their
  structure through editing, saving and restoring. A flattened chip row
  cannot express `Open AND (High priority OR Overdue)`.
- **Draft versus applied.** Edits never change the results until Apply
  succeeds. An incomplete or invalid edit keeps the last applied expression.
- **Schema drift.** A saved filter that names a field the application has
  since retired keeps that rule in place, explains the problem and blocks
  Apply until the user repairs or removes the rule.
- **Typed values.** Choice, yes/no, date, text and number fields offer only
  compatible operators and values. Missing values, empty text, `0` and
  `false` keep distinct meanings.

## Non-goals

- **Quick-filter chips** or a single-row filter bar. A later design can map a
  chip row onto the same expression.
- **A general row evaluator** in the first slice. This spec defines
  [reference semantics](#reference-semantics) so a local matcher and a server
  translation agree. **Reversed 2026-12-06:** `matchQueryExpression` ships as
  a tree-shakable export; see the
  [expression matcher amendment](#query-matcher-amendment). Server
  translation stays the app's.
- **Fetching and persistence.** The component never loads records, sends
  requests or writes saved filters.
- **Report definitions.** Column selection, sorting, grouping, aggregation
  and result previews stay outside this component.
- **Application-defined operators.** A field can still use a
  [custom value editor](#value-editor-customization). The builder does not load
  choice options either; a field can accept
  [choices the app loads later](#query-partial-options). Relative dates were a
  non-goal until the operator [`during`](#query-periods).
- **Dragging rules or groups.** New rules and groups are appended, and restored
  order is always kept. Moving and duplicating were a non-goal of the first slice
  (see Q4). They are possible through the
  [`itemActions` slot](#query-item-actions-amendment).
- **A themed recipe** in `@ghostvue/themes` in the first slice (see Q6). An
  opt-in recipe stylesheet follows; see the
  [themed recipe amendment](#query-builder-themed-recipe-amendment).

## Public API

### Parts and exports

The first slice adds these exports to `@ghostvue/vue`:

| Export                    | Kind       | Contract                                                                                                             |
| ------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `useGhostQueryBuilder`    | Composable | Render-free draft and applied state, tree edits, Apply, restore, reset and clear. See [Composable](#composable).     |
| `GhostQueryBuilder`       | Component  | Thin unstyled component over the composable: renders the tree, names, issues, focus recovery and announcements.      |
| `defineQueryFields`       | Function   | Identity helper that keeps literal field ids, types and option values so expressions and slots narrow by field.      |
| `validateQueryExpression` | Function   | Pure, synchronous parse and validation of unknown input against a field schema. Used by restore, usable on a server. |
| Public types              | Types      | Field schema, expression, draft, issue, message, slot and result types listed below.                                 |

Following the headless pattern in the
[architecture rules](../contributing/architecture-rules.md), behavior lives in
`useGhostQueryBuilder` and `GhostQueryBuilder` is a thin unstyled component
built on it. The tree is rendered by the root component. Groups and rules are
not separate public components in the first slice. Their DOM is reached
through documented [`data-part` hooks](#rendering-and-customization), and the
value editor is replaceable through the
[`value` slot](#value-editor-customization).

### Field schema

The application owns the schema. A field's `id` is the stable identifier that
saved expressions store. Its `label` can change without breaking a saved
filter.

```ts
type GhostQueryFieldType = 'choice' | 'boolean' | 'date' | 'text' | 'number'

interface GhostQueryFieldBase<Id extends string = string> {
  /** Stable identifier stored in expressions. Never reuse a retired id. */
  id: Id
  /** Visible name. May change between releases of the app. */
  label: string
  description?: string
  /** Key passed to the `value` slot so the app can choose a custom editor. */
  editor?: string
  /**
   * Keeps the label for rules in saved filters. A retired field is never
   * offered for a new rule, and a rule that uses it blocks Apply.
   */
  retired?: boolean
  /** Synchronous business validation of a complete value. */
  validate?: (value: unknown, operator: string) => string | null
}

interface GhostQueryChoiceOption<Value extends string = string> {
  /** Non-empty and unique within the field. */
  value: Value
  label: string
  /** Kept for saved filters. Not offered for new values. Blocks Apply. */
  retired?: boolean
}

type GhostQueryPresenceOperator = 'isMissing' | 'isPresent'
type GhostQueryChoiceOperator =
  'is' | 'isNot' | 'isAnyOf' | 'isNoneOf' | GhostQueryPresenceOperator
type GhostQueryBooleanOperator = 'is' | GhostQueryPresenceOperator
type GhostQueryDateOperator =
  'on' | 'before' | 'after' | 'between' | GhostQueryPresenceOperator
type GhostQueryTextOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'isEmpty'
  | 'isNotEmpty'
  | GhostQueryPresenceOperator
type GhostQueryNumberOperator =
  | 'equals'
  | 'notEquals'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'between'
  | GhostQueryPresenceOperator

/** Operators that never take a value, whatever the field's options. */
type GhostQueryValuelessOperator =
  GhostQueryPresenceOperator | 'isEmpty' | 'isNotEmpty'

/** Non-empty subset and order of a type's operators. The first is the default. */
type GhostQueryOperatorList<Operator extends string> = readonly [
  Operator,
  ...Operator[],
]

type GhostQueryField =
  | (GhostQueryFieldBase & {
      type: 'choice'
      options: readonly GhostQueryChoiceOption[]
      operators?: GhostQueryOperatorList<GhostQueryChoiceOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'boolean'
      operators?: GhostQueryOperatorList<GhostQueryBooleanOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'date'
      min?: string
      max?: string
      operators?: GhostQueryOperatorList<GhostQueryDateOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'text'
      operators?: GhostQueryOperatorList<GhostQueryTextOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'number'
      min?: number
      max?: number
      step?: number
      operators?: GhostQueryOperatorList<GhostQueryNumberOperator>
    })
```

An omitted `operators` list means every operator of the type, in the order of
the [operator table](#operators-and-values). The tuple type rejects an empty
list and any operator of another type at compile time. Because schemas can
also come from untyped sources, the same rules hold at runtime: unknown and
repeated entries are dropped with a development warning, and a list with no
valid operator left makes the field unusable. Such a field is not offered for
new rules, and a rule that uses it gets a blocking `field-misconfigured`
issue. A restored rule whose operator belongs to the type but is excluded by
the field's list gets `operator-incompatible`.

`defineQueryFields` follows the precedent of `defineDataTableColumns`. It
returns its argument unchanged and preserves literal types:

```ts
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
      { value: 'low', label: 'Low' },
      { value: 'normal', label: 'Normal' },
      { value: 'high', label: 'High' },
    ],
  },
  { id: 'overdue', label: 'Overdue', type: 'boolean' },
  { id: 'archived', label: 'Archived', type: 'boolean' },
  { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
  { id: 'estimate', label: 'Estimate (points)', type: 'number', min: 0 },
  { id: 'dueDate', label: 'Due date', type: 'date' },
  {
    id: 'severity',
    label: 'Severity',
    type: 'choice',
    retired: true,
    options: [],
  },
] as const)
```

Option `value`s must be non-empty and unique within a choice field, as in
[GhostSelect](/specs/select), which does not support `''` as an option
value. Untyped schemas are checked at runtime: a choice field with a
repeated or empty option value is a configuration error with a development
warning that names the value. The field is not offered for new rules, and
every rule that uses it gets a blocking `field-misconfigured` issue, so a
repeated value can never be stored ambiguously and no value is
stored that the editor cannot select.

A choice field that is not retired must have at least one option. Its
value-taking operators could never be satisfied otherwise. A choice field
with an empty `options` list is a configuration error with a development
warning, handled like a repeated option value: it is not offered for new
rules, and every rule that uses it gets a blocking `field-misconfigured`
issue. The types agree: such a field's option value type is `never`, and
`GhostQueryRule` has no member for it, so no rule on it compiles, not even a
presence rule. A retired choice field may have an empty `options` list,
as `severity` does above, because it is never offered and its rules
already report `field-retired`.

A number field's `step`, when given, must be a finite number greater than
`0`, as [GhostNumberInput](/specs/number-input) requires. A `step` of `0`, a
negative number, `NaN` or an infinity is a configuration error with a
development warning that names the field, handled the same way: the field is
not offered for new rules, and every rule that uses it gets a blocking
`field-misconfigured` issue. The editor never substitutes another step.

A date field's `min` and `max`, when given, must be real ISO calendar dates
`'YYYY-MM-DD'` (so `'2026-02-30'` is rejected), and `min` must not be later
than `max`. [GhostDatePicker](/specs/date-picker) treats reversed bounds as a
configuration error, and the builder converts bounds with `parseDate`. A
bound that is not such a date, or a `min` after `max`, is a configuration
error with a development warning that names the field, handled the same
way: the field is not offered for new rules, and every rule that uses it
gets a blocking `field-misconfigured` issue.

Field ids must be unique, non-empty strings. Duplicate field ids are a
configuration error: a development warning names the id, no field with that
id is offered for new rules, and every rule that uses the id gets a blocking
`field-duplicate` issue on its field control.

### Operators and values

Operators are fixed per field type. A field's `operators` list can restrict
or reorder them but cannot add new ones. All values are JSON-native so a
saved expression round-trips through `JSON.stringify` and `JSON.parse`.

| Field type | Operators                                                                                 | Value                                                    |
| ---------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `choice`   | `is`, `isNot`                                                                             | One option value (`string`)                              |
| `choice`   | `isAnyOf`, `isNoneOf`                                                                     | Non-empty array of option values, de-duplicated on Apply |
| `boolean`  | `is`                                                                                      | `true` or `false`                                        |
| `date`     | `on`, `before`, `after`                                                                   | ISO calendar date `'YYYY-MM-DD'`                         |
| `date`     | `between`                                                                                 | `{ start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' }`, inclusive  |
| `text`     | `equals`, `notEquals`, `contains`, `notContains`, `startsWith`                            | Non-empty `string`, stored exactly as typed              |
| `text`     | `isEmpty`, `isNotEmpty`                                                                   | None. Tests for the empty string `""`                    |
| `number`   | `equals`, `notEquals`, `lessThan`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual` | Finite `number`. `-0` is stored as `0`                   |
| `number`   | `between`                                                                                 | `{ min: number, max: number }`, inclusive, `min <= max`  |
| Every type | `isMissing`, `isPresent`                                                                  | None. Tests for an absent or `null` record value         |

An operator without a value omits the `value` key. An expression never uses
`null` as a value: "missing" is an operator, not a value. `0`, `false` and
`""` are ordinary values (see [Missing, empty, zero and false](#missing-empty-zero-and-false)).

The first operator in a field's list is the default for a new rule and after
a field change.

### Expression

```ts
type GhostQueryFields = readonly GhostQueryField[]

interface GhostQueryExpression<
  Fields extends GhostQueryFields = GhostQueryFields,
> {
  version: 1
  root: GhostQueryGroup<Fields>
}

interface GhostQueryGroup<Fields extends GhostQueryFields = GhostQueryFields> {
  kind: 'group'
  id: string
  combinator: 'and' | 'or'
  /** NOT on the whole group: matches records the group does not match. */
  not: boolean
  children: readonly (GhostQueryRule<Fields> | GhostQueryGroup<Fields>)[]
}

/** One member per usable field, operator and value shape. Retired and option-less choice fields are excluded. */
type GhostQueryRule<Fields extends GhostQueryFields = GhostQueryFields> =
  GhostQueryRuleForField<Fields[number]>

type GhostQueryRuleForField<F> = F extends GhostQueryField
  ? F extends { retired: true }
    ? never
    : F extends { type: 'choice' } // a choice field with no options is unusable
      ? [GhostQueryOptionValueOf<F>] extends [never]
        ? never
        : GhostQueryRuleForOperator<F, GhostQueryOperatorOf<F>>
      : GhostQueryRuleForOperator<F, GhostQueryOperatorOf<F>>
  : never

type GhostQueryRuleForOperator<
  F extends GhostQueryField,
  Op extends string,
> = Op extends string // distributes over the operator union
  ? Op extends GhostQueryValuelessOperator
    ? { kind: 'rule'; id: string; field: F['id']; operator: Op }
    : {
        kind: 'rule'
        id: string
        field: F['id']
        operator: Op
        value: GhostQueryValueOf<F, Op>
      }
  : never

interface GhostQueryOperatorsByType {
  choice: GhostQueryChoiceOperator
  boolean: GhostQueryBooleanOperator
  date: GhostQueryDateOperator
  text: GhostQueryTextOperator
  number: GhostQueryNumberOperator
}

/** The field's own `operators` list when given, else every operator of its type. */
type GhostQueryOperatorOf<F extends GhostQueryField> = F extends {
  operators: GhostQueryOperatorList<infer Op>
}
  ? Op
  : GhostQueryOperatorsByType[F['type']]

/** Complete value for one operator; `never` for valueless operators. */
type GhostQueryValueOf<
  F extends GhostQueryField,
  Op extends string,
> = Op extends GhostQueryValuelessOperator
  ? never
  : F extends { type: 'choice' }
    ? Op extends 'isAnyOf' | 'isNoneOf'
      ? readonly [GhostQueryOptionValueOf<F>, ...GhostQueryOptionValueOf<F>[]]
      : GhostQueryOptionValueOf<F>
    : F extends { type: 'boolean' }
      ? boolean
      : F extends { type: 'date' }
        ? Op extends 'between'
          ? { start: string; end: string }
          : string
        : F extends { type: 'number' }
          ? Op extends 'between'
            ? { min: number; max: number }
            : number
          : F extends { type: 'text' }
            ? string
            : never

/** The schema-wide value union, used where no field is known. */
type GhostQueryValue =
  | string
  | number
  | boolean
  | readonly string[]
  | { start: string; end: string }
  | { min: number; max: number }
```

`GhostQueryExpression<Fields>` is recursive: groups hold rules and groups
typed by the same `Fields`. Each rule is a union member per usable field and
operator, so `rule.field === 'priority'` narrows `operator` to the choice
operators, and `operator === 'is'` then narrows `value` to
`'low' | 'normal' | 'high'` (`isAnyOf` to a non-empty array of them, and a
presence operator to no `value` key). Whether a rule has a `value` key
depends only on its operator, never on the inferred value type: every
operator outside `GhostQueryValuelessOperator` requires `value`. With the default type argument, the
same types describe any schema with `field: string`. The applied
expression always has this narrowed type because Apply validated it. The
draft uses the wider [`GhostQueryDraft`](#draft) type so that restored and
half-edited rules are preserved for repair.

Rule and group `id`s are stable strings. They survive save and restore and
identify which rule an issue belongs to. Ids must be unique within one
expression. New nodes receive ids from the `createId` prop.

### Draft

The draft mirrors the expression node for node, with the same `kind`, `id`,
`combinator`, `not` and child order. Only rules are wider:

```ts
interface GhostQueryDraft {
  version: 1
  root: GhostQueryDraftGroup
}

interface GhostQueryDraftGroup {
  kind: 'group'
  id: string
  combinator: 'and' | 'or'
  not: boolean
  /** Document order. An empty nested group is a `group-empty` issue. */
  children: readonly GhostQueryDraftNode[]
}

interface GhostQueryDraftRule {
  kind: 'rule'
  id: string
  /** `null` until the user picks a field. May name an unknown field. */
  field: string | null
  /** `null` until a field is picked. May be incompatible with the field. */
  operator: string | null
  /** Absent when no value has been entered or the operator takes none. */
  value?: GhostQueryDraftValue
}

type GhostQueryDraftNode = GhostQueryDraftGroup | GhostQueryDraftRule

type GhostQueryDraftValue =
  | GhostQueryValue
  | GhostQueryPartialDateRange
  | GhostQueryPartialNumberRange
  | GhostQueryStoredValue

/** Date `between` with one or both ends still empty. */
interface GhostQueryPartialDateRange {
  start: string | null
  end: string | null
}

/** Number `between` with one or both ends still empty. */
interface GhostQueryPartialNumberRange {
  min: number | null
  max: number | null
}

/** A restored value that fits no shape for its field, kept verbatim for display. */
interface GhostQueryStoredValue {
  kind: 'stored'
  raw: unknown
}

type GhostQueryFieldById<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = Extract<Fields[number], { id: Id }>

/** Literal option values of a choice field, from `defineQueryFields`; `never` for `options: []`. */
type GhostQueryOptionValueOf<F> = F extends {
  type: 'choice'
  options: infer Options extends readonly GhostQueryChoiceOption[]
}
  ? Options[number]['value']
  : never

/** Values an editor may propose for one field, for any of its operators. */
type GhostQueryDraftValueForField<F extends GhostQueryField> = F extends {
  type: 'choice'
}
  ? GhostQueryOptionValueOf<F> | readonly GhostQueryOptionValueOf<F>[]
  : F extends { type: 'boolean' }
    ? boolean
    : F extends { type: 'date' }
      ? string | GhostQueryPartialDateRange
      : F extends { type: 'number' }
        ? number | GhostQueryPartialNumberRange
        : F extends { type: 'text' }
          ? string
          : never

type GhostQueryDraftValueFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = GhostQueryDraftValueForField<GhostQueryFieldById<Fields, Id>>

/** What a rule on this field can hold: proposals plus a restored stored value. */
type GhostQueryDraftValueReadFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = GhostQueryDraftValueFor<Fields, Id> | GhostQueryStoredValue
```

`GhostQueryDraftValueFor` is keyed by field, not operator, because an
operator change keeps the editor mounted. Which member an operator uses
follows the [operator table](#operators-and-values):

| Field type | Operators                                         | Draft value an editor proposes                                    |
| ---------- | ------------------------------------------------- | ----------------------------------------------------------------- |
| `choice`   | `is`, `isNot`                                     | One literal option value                                          |
| `choice`   | `isAnyOf`, `isNoneOf`                             | Array of literal option values; `[]` while empty                  |
| `boolean`  | `is`                                              | `true` or `false`                                                 |
| `date`     | `on`, `before`, `after`                           | `'YYYY-MM-DD'`                                                    |
| `date`     | `between`                                         | `GhostQueryPartialDateRange`; complete when both ends are strings |
| `number`   | comparisons                                       | Finite `number`                                                   |
| `number`   | `between`                                         | `GhostQueryPartialNumberRange`; complete when both ends are set   |
| `text`     | comparisons                                       | Non-empty `string`                                                |
| Any        | `isMissing`, `isPresent`, `isEmpty`, `isNotEmpty` | None: the value slot does not render and `value` is absent        |

A value of the field's type that does not fit the current operator (an array
for `is`, a single date for `between`) is kept and reports `value-invalid` on
Apply. Editors never propose `GhostQueryStoredValue`; it appears only after
restore and is replaced by the first `setValue`.

Traverse the draft recursively from `root`, visiting `children` in order;
that order is the document order used for issues and focus. Every edit
produces a new draft object, so consumers can watch it by reference. Each
draft is deeply frozen when created. Nodes an edit does not touch are shared
with the previous draft, so an edit freezes only the nodes it creates, and
`setValue` stores a frozen copy, never the editor's own object. How each
incomplete state is represented, and what Apply and `validateQueryExpression`
report for it:

| Draft state                        | Representation                                       | Issue on Apply                    |
| ---------------------------------- | ---------------------------------------------------- | --------------------------------- |
| New rule, no field yet             | `field: null`, `operator: null`, no `value`          | `field-required`                  |
| Field picked, operator not chosen  | Never: picking a field sets its default operator     | —                                 |
| Unknown or retired field           | `field: 'severity'`, stored operator and value kept  | `field-unknown` / `field-retired` |
| Operator not valid for the field   | `operator: 'contains'` kept as stored                | `operator-incompatible`           |
| Empty text, number, date or choice | No `value` key (cleared inputs remove it)            | `value-required`                  |
| Empty multi-choice                 | `value: []`                                          | `value-required`                  |
| Half-entered date range            | `value: { start: '2026-12-01', end: null }`          | `value-incomplete`                |
| Half-entered number range          | `value: { min: 1, max: null }`                       | `value-incomplete`                |
| Restored value of the wrong shape  | `value: { kind: 'stored', raw: 'abc' }`              | `value-invalid`                   |
| Editor holding uncommitted text    | Not in the draft; tracked per rule from `setPending` | `value-pending`                   |

Clearing a number input removes `value` rather than storing `0`, and an empty
text input removes `value` rather than storing `""`, which keeps
[missing, empty, zero and false](#missing-empty-zero-and-false) distinct. A
restored `""` on a text comparison stays as stored and reports
`value-required`. Pending editor state is kept outside the draft so it never
affects `dirty` or a saved filter. A valid draft converts to the expression
one to one: `field` and `operator` become non-null strings, `value` keeps
only complete shapes, and nothing else changes.

### Validation

```ts
function validateQueryExpression<
  const Fields extends readonly GhostQueryField[],
>(input: unknown, fields: Fields): GhostQueryValidationResult<Fields>

type GhostQueryMalformedReason =
  'malformed' | 'unsupported-version' | 'duplicate-id'

type GhostQueryValidationResult<Fields extends GhostQueryFields> =
  | {
      status: 'valid'
      /** Frozen, normalized expression ready to execute or apply. */
      expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
      draft: GhostQueryDeepReadonly<GhostQueryDraft>
      issues: readonly []
    }
  | {
      status: 'needs-repair'
      /** Every node in its original position, for display and repair. */
      draft: GhostQueryDeepReadonly<GhostQueryDraft>
      issues: readonly [GhostQueryIssue, ...GhostQueryIssue[]]
    }
  | { status: 'malformed'; reason: GhostQueryMalformedReason }
```

The function is pure and synchronous, never throws for any input, and never
mutates `input` or `fields`. It runs in two stages:

1. **Structure.** Input that is not a version 1 expression (not an object, a
   root that is not a group, a node without `kind` or `id`, a non-array
   `children`, a combinator other than `and`/`or`, a non-boolean `not`, or a
   field or operator that is not a string) returns `malformed`. A newer
   `version` returns `unsupported-version`; repeated node ids return
   `duplicate-id`. No draft is produced.
2. **Meaning.** A structurally sound expression is checked against `fields`
   with the same rules as Apply, except `value-pending`, which only a mounted
   editor can report. Any issue returns `needs-repair` with the draft and a
   non-empty issue list in document order. Otherwise the result is `valid`
   with both the normalized expression and its draft.

`restore` and `defaultExpression` use this function. A server or loader can
call it to decide whether a saved filter is executable before rendering.

### Props and configuration

| Prop                | Type                                  | Default          | Contract                                                                                                                                                                                                                                        |
| ------------------- | ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fields`            | `readonly GhostQueryField[]`          | required         | Consumer-owned schema. Reactive: a change revalidates the draft and never changes the applied expression.                                                                                                                                       |
| `defaultExpression` | `unknown`                             | `null`           | Initial draft, read once at setup through `validateQueryExpression`. Malformed input starts an empty draft and reports a development warning.                                                                                                   |
| `applyDefault`      | `boolean`                             | `false`          | When the default expression has no blocking issue, it is also the initial applied expression at revision `1`. No `apply` event is emitted for it.                                                                                               |
| `createId`          | `(kind: 'rule' \| 'group') => string` | instance counter | Mints ids for nodes the user adds. Never called during setup, so a random or counter id is SSR-safe. The default prefixes a `useGhostId` value and skips ids already in the draft. A returned duplicate is a development error and is replaced. |
| `maxDepth`          | `number`                              | `3`              | Nesting levels the user can create, counting the root as 1. Restored deeper groups are kept and stay editable, but offer no Add group action.                                                                                                   |
| `disabled`          | `boolean`                             | `false`          | Disables every control. Programmatic `restore`, `reset`, `clear` and `apply` still work.                                                                                                                                                        |
| `readonly`          | `boolean`                             | `false`          | Renders the draft as static text with no form controls and no add or remove actions (Q7). `disabled` takes precedence.                                                                                                                          |
| `messages`          | `Partial<GhostQueryBuilderMessages>`  | English defaults | Reactive overrides for every component-owned string. See [Messages](#messages).                                                                                                                                                                 |

The root requires an accessible name through native `aria-label` or
`aria-labelledby`, for example the visible heading "Issue filter". A
development warning reports a missing name.

### v-model contracts

There is no `v-model` in the first slice. The draft is internal state, and the
applied expression changes only through Apply. A controlled applied value
would let a parent install an expression that never passed validation, which
breaks the guarantee that the applied expression is always executable. Apps
load a saved filter with [`restore`](#events-slots-and-exposed-methods) and
read the applied expression from the `apply` event or the exposed state.

### Events, slots, and exposed methods

**Event.** `apply(payload: GhostQueryApplyEvent<Fields>)`
is emitted after every successful Apply, including a programmatic one and an
Apply of an unchanged draft (a refresh). The expression is a fresh, frozen,
deep copy. `revision` increases by one for every successful Apply and never
decreases for the life of the instance. A failed Apply emits nothing.

**Exposed methods and state** (template ref). The same members are bound to
the `actions` slot.

| Member                     | Type                                                                   | Contract                                                                                                                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apply(options?)`          | `(o?: { focus?: boolean }) => GhostQueryApplyResult`                   | Validates the draft. Success replaces the applied expression and emits `apply`. Failure keeps it, shows every issue and, unless `focus: false`, focuses the first invalid control.                         |
| `restore(input, options?)` | `(input: unknown, o?: { apply?: boolean }) => GhostQueryRestoreResult` | Replaces the draft with a parsed expression. With `apply: true` it then applies without moving focus. Malformed input changes nothing.                                                                     |
| `reset()`                  | `() => void`                                                           | Replaces the draft with the baseline: the applied expression, else the last restored or default input, else an empty root group.                                                                           |
| `clear()`                  | `() => void`                                                           | Replaces the draft with an empty root group, keeping the root id. Does not apply.                                                                                                                          |
| `draft`                    | `GhostQueryDeepReadonly<GhostQueryDraft>`                              | Current draft. Read-only; edit through the UI or `restore`.                                                                                                                                                |
| `applied`                  | `GhostQueryDeepReadonly<GhostQueryExpression<Fields>> \| null`         | Last applied expression, or `null` before the first Apply.                                                                                                                                                 |
| `revision`                 | `number`                                                               | Revision of `applied`; `0` before the first Apply.                                                                                                                                                         |
| `dirty`                    | `boolean`                                                              | `true` when the draft differs from `applied` (or from an empty root when nothing is applied).                                                                                                              |
| `issues`                   | `readonly GhostQueryIssue[]`                                           | Current blocking issues of the draft, in document order, whether or not they are displayed yet.                                                                                                            |
| `appliedIssues`            | `readonly GhostQueryIssue[]`                                           | Issues found when `applied` is revalidated against the current `fields`. Empty unless a schema change made the applied expression stale. See [Schema changes](#schema-changes-and-the-applied-expression). |

```ts
/** Recursively read-only view of a frozen draft or expression snapshot. */
type GhostQueryDeepReadonly<T> = T extends object
  ? { readonly [K in keyof T]: GhostQueryDeepReadonly<T[K]> }
  : T

interface GhostQueryApplyEvent<Fields extends GhostQueryFields> {
  expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
  revision: number
}

type GhostQueryApplyResult<Fields extends GhostQueryFields> =
  | {
      ok: true
      expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
      revision: number
    }
  | { ok: false; issues: readonly GhostQueryIssue[] }

/** Mirrors the validation result: `issues` is empty when status was `valid`. */
type GhostQueryRestoreResult =
  | { ok: true; issues: readonly GhostQueryIssue[]; applied: boolean }
  | { ok: false; reason: GhostQueryMalformedReason }

interface GhostQueryIssue {
  nodeId: string
  code: GhostQueryIssueCode
  /** Which control the issue is attached to. */
  target: 'field' | 'operator' | 'value' | 'group'
  message: string
}

type GhostQueryIssueCode =
  | 'field-required'
  | 'field-unknown'
  | 'field-retired'
  | 'field-duplicate'
  | 'field-misconfigured'
  | 'operator-incompatible'
  | 'value-required'
  | 'value-incomplete'
  | 'value-pending'
  | 'value-invalid'
  | 'value-out-of-range'
  | 'range-order'
  | 'option-retired'
  | 'value-rejected'
  | 'group-empty'
```

**Slots.**

- `actions` binds
  `{ apply, reset, clear, applied, revision, dirty, issues, appliedIssues }`
  and renders after the root group, typically the Apply and Reset buttons. The
  app renders its own Save button, usually here.
- `value` replaces the value editor of every rule. See
  [Value editor customization](#value-editor-customization).
- `empty` renders inside an empty root group, before its Add rule action.
  Default content is `messages.emptyRoot` ("No conditions. All issues match.").
- `itemActions` renders for every condition and nested group, before its Remove
  button, for the app's own duplicate and move controls. See the
  [Duplicate and move amendment](#query-item-actions-contract).

### Composable

`useGhostQueryBuilder(options)` holds the behavior. `GhostQueryBuilder` calls
it with its props, passing `fields`, `maxDepth`, `disabled` and `readonly` as
getters so the composable sees their current values, and adds only DOM
concerns: names, issue relationships, focus movement and announcements. Consumers who need fully custom markup call
the composable and take on those concerns themselves, as the
[accessibility contract](#accessibility-contract) describes.

```ts
interface UseGhostQueryBuilderOptions<
  Fields extends readonly GhostQueryField[],
> {
  fields: MaybeRefOrGetter<Fields>
  defaultExpression?: unknown
  applyDefault?: boolean
  createId?: (kind: 'rule' | 'group') => string
  maxDepth?: MaybeRefOrGetter<number>
  /** Default `false`. Edit methods do nothing while `true`. */
  disabled?: MaybeRefOrGetter<boolean>
  /** Default `false`. Edit methods do nothing while `true`. */
  readonly?: MaybeRefOrGetter<boolean>
  onApply?: (event: GhostQueryApplyEvent<Fields>) => void
}

interface UseGhostQueryBuilderReturn<Fields extends GhostQueryFields> {
  draft: Readonly<Ref<GhostQueryDeepReadonly<GhostQueryDraft>>>
  applied: Readonly<
    Ref<GhostQueryDeepReadonly<GhostQueryExpression<Fields>> | null>
  >
  revision: Readonly<Ref<number>>
  dirty: Readonly<Ref<boolean>>
  /** Non-empty when a schema change made `applied` stale. */
  appliedIssues: Readonly<Ref<readonly GhostQueryIssue[]>>
  /** All current blocking issues of the draft. */
  issues: Readonly<Ref<readonly GhostQueryIssue[]>>
  /** Issues to display under the timing rule in the state model. */
  shownIssues: Readonly<Ref<readonly GhostQueryIssue[]>>
  apply(): GhostQueryApplyResult<Fields>
  restore(
    input: unknown,
    options?: { apply?: boolean },
  ): GhostQueryRestoreResult
  reset(): void
  clear(): void
  /** New rule id, or `null` when nothing was inserted. */
  addRule(groupId: string): string | null
  /** New group id, or `null` when nothing was inserted. */
  addGroup(groupId: string): string | null
  removeNode(nodeId: string): void
  /** Id of the copy, or `null` when nothing was inserted. */
  duplicateNode(nodeId: string): string | null
  /** `index` counts without the moved node. Default: the end. */
  moveNode(nodeId: string, groupId: string, index?: number): boolean
  setCombinator(groupId: string, combinator: 'and' | 'or'): void
  setNot(groupId: string, not: boolean): void
  setField(ruleId: string, fieldId: string): void
  setOperator(ruleId: string, operator: string): void
  setValue(ruleId: string, value: GhostQueryDraftValue | undefined): void
  setPending(ruleId: string, message: string | null): void
}
```

Every edit method creates a new draft and never mutates a previous one.
`draft` and `applied` hold frozen snapshots and are exposed as read-only
refs, so neither the ref nor any node in it can be written; edits go through
these methods.
`addRule` and `addGroup` return the new node id, and `addGroup` adds one
empty condition to the new group. They return `null` and leave the draft
unchanged when `groupId` names no group, when the builder is disabled or
read-only, or, for `addGroup`, when the group is already at `maxDepth`.
While `disabled` or `readonly` is `true`, every edit method (`addRule`
through `setPending`) leaves the draft unchanged without a warning; `apply`,
`restore`, `reset` and `clear` still work, as the props describe.
`setField` applies the operator and value carry-over described in the
[retired field walkthrough](#retired-field-and-repair).
Methods on an unknown id do nothing and warn in development.
`removeNode`, `duplicateNode` and `moveNode` on `draft.root.id` also do nothing and
warn in development: the root group is never removed, copied or moved, and `clear()` is the way to empty it. The
composable does not touch the DOM, so `apply()` here never moves focus; the component's
`apply` adds focus on failure. The composable is SSR-safe and creates no
listeners or timers.

### Value editor customization

The `value` slot is the supported path for an application-supplied editor.
It renders once per rule that has a known field and an operator that takes a
value. Its bindings are typed by field:

```ts
/** One member per field id, so checking `fieldId` narrows every binding. */
type GhostQueryValueSlotProps<Fields extends readonly GhostQueryField[]> = {
  [Id in Fields[number]['id']]: GhostQueryValueSlotPropsFor<Fields, Id>
}[Fields[number]['id']]

interface GhostQueryValueSlotPropsFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> {
  /** Top-level discriminants: TypeScript does not narrow on `field.id`. */
  fieldId: Id
  fieldType: Extract<Fields[number], { id: Id }>['type']
  field: Extract<Fields[number], { id: Id }>
  rule: GhostQueryDeepReadonly<GhostQueryDraftRule>
  /** The rule's operator, which takes a value for this slot to render. */
  operator: string
  /** Current draft value, possibly incomplete, stored or absent. */
  value: GhostQueryDraftValueReadFor<Fields, Id> | undefined
  /** Proposes a new draft value for this field only; `undefined` removes it. Never applies. */
  setValue(value: GhostQueryDraftValueFor<Fields, Id> | undefined): void
  /**
   * Reports text the editor holds but has not committed yet. While set,
   * Apply reports `value-pending` with this message on the rule.
   */
  setPending(message: string | null): void
  /** Bindings for the editor's labelled control(s). */
  controlProps: {
    id: string
    'aria-labelledby': string
    'aria-describedby'?: string
    'aria-invalid'?: 'true'
    disabled: boolean
    readonly: boolean
  }
  /** Renders the built-in editor for this rule. */
  DefaultEditor: Component
}
```

Checking `slot.fieldId` (or `slot.fieldType`) narrows `field`, `value` and
`setValue` together, so `setValue(123)` on a text field fails to compile.
A typical slot picks a custom editor by field and otherwise renders the
default:

```vue
<GhostQueryBuilder :fields="fields" aria-labelledby="filter-heading">
  <template #value="slot">
    <PersonPicker
      v-if="slot.fieldId === 'assignee'"
      v-bind="slot.controlProps"
      :model-value="typeof slot.value === 'string' ? slot.value : ''"
      @update:model-value="slot.setValue"
      @pending="slot.setPending"
    />
    <component :is="slot.DefaultEditor" v-else />
  </template>
</GhostQueryBuilder>
```

The builder still validates the value against the field type and `validate`,
so a custom editor cannot apply an incompatible value. An editor that keeps
unparsed text (for example a half-typed name) must call `setPending` so Apply
cannot silently use the previous value. The editor owns its own keyboard
behavior inside its control, and must keep focus inside the rule.

### Messages

Export `GhostQueryBuilderMessages` with English defaults, following the
message-override pattern of [GhostTagsInput](/specs/tags-input#messages).
Overrides are read when text is produced, so a locale change updates names
and the next announcement. Formatters receive positions and labels and handle
plurals.

| Key                                           | English default                                                       |
| --------------------------------------------- | --------------------------------------------------------------------- |
| `groupName(path)`                             | `Group {path}` (root: the root's accessible name)                     |
| `combinatorLabel`                             | `Match`                                                               |
| `combinatorAnd` / `Or`                        | `All conditions (AND)` / `Any condition (OR)`                         |
| `notLabel`                                    | `NOT: exclude records that match this group`                          |
| `ruleName(index)`                             | `Condition {index}`                                                   |
| `fieldLabel` / `operatorLabel` / `valueLabel` | `Field` / `Operator` / `Value`                                        |
| `rangeStart` / `rangeEnd`                     | `From` / `To`                                                         |
| `addRule` / `addGroup`                        | `Add condition` / `Add group`                                         |
| `removeRule(index, summary)`                  | `Remove condition {index}: {summary}`                                 |
| `removeRuleLabel`                             | `Remove`                                                              |
| `removeGroup(path)`                           | `Remove group {path}`                                                 |
| `operator(op, type)`                          | `is`, `is not`, `is any of`, `is missing`, `is empty text`, and so on |
| `issue(issue, context)`                       | See [issue messages](#issue-messages)                                 |
| `announceApplied`                             | `Filter applied.`                                                     |
| `announceBlocked(count)`                      | `Filter not applied. {count} conditions need attention.`              |
| `announceRestored(count)`                     | `Saved filter opened. {count} conditions need attention.`             |
| `announceAdded` / `announceRemoved`           | `Condition added.` / `Condition {index} removed.`                     |
| `announceDuplicated(kind)`                    | `Condition duplicated.`                                               |
| `announceMoved(kind, position, groupName)`    | `Condition moved to position {position} in {groupName}.`              |
| `rootName`                                    | `Top level`                                                           |
| `emptyRoot`                                   | `No conditions. All issues match.`                                    |

User-facing text says "condition" because filter users rarely say "rule". API
names keep `rule`.

#### Issue messages

| Code                    | Attached to | English default                                                                                           |
| ----------------------- | ----------- | --------------------------------------------------------------------------------------------------------- |
| `field-required`        | field       | Choose a field.                                                                                           |
| `field-unknown`         | field       | `{fieldId}` is no longer available. Choose another field or remove this condition.                        |
| `field-retired`         | field       | `{label}` is no longer available. Choose another field or remove this condition.                          |
| `field-duplicate`       | field       | `{label}` is defined more than once, so it cannot be used. Choose another field or remove this condition. |
| `field-misconfigured`   | field       | `{label}` is set up incorrectly and cannot be used. Choose another field or remove this condition.        |
| `operator-incompatible` | operator    | `{operator}` does not work with `{label}`. Choose another operator.                                       |
| `value-required`        | value       | Enter a value. To match an empty value, choose "is empty text" or "is missing".                           |
| `value-incomplete`      | value       | Enter both dates. / Enter both numbers.                                                                   |
| `value-pending`         | value       | The custom editor's message, else: Finish entering this value.                                            |
| `value-invalid`         | value       | Enter a valid `{type}`.                                                                                   |
| `value-out-of-range`    | value       | Enter a value between `{min}` and `{max}`.                                                                |
| `range-order`           | value       | The start must be on or before the end.                                                                   |
| `option-retired`        | value       | `{label}` is no longer an option. Choose another value or remove this condition.                          |
| `value-rejected`        | value       | The field's `validate` message.                                                                           |
| `group-empty`           | group       | Add a condition to this group or remove it.                                                               |

## State model

The builder holds two independent values:

- **Draft.** What the user is editing. It can be incomplete or invalid and
  can contain unknown fields. It is never emitted on its own.
- **Applied.** The last expression that passed validation, with its
  `revision`. Only a successful Apply changes it.

Saving is an application action, not a component state. The app reads
`applied` (see Q1) and persists it. Restoring goes through `restore`.

### Transitions

| From | Action                                    | Draft                               | Applied and revision             | Visible result                                                                                                        |
| ---- | ----------------------------------------- | ----------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Any  | Edit a control                            | Updated                             | Unchanged                        | `dirty` becomes `true` when it differs. Shown issues update live.                                                     |
| Any  | Apply, no blocking issue                  | Normalized to the applied value     | Deep copy, revision + 1          | `apply` emitted, "Filter applied." announced, focus stays. `dirty` is `false`.                                        |
| Any  | Apply, blocking issues                    | Unchanged, issues now shown         | Unchanged                        | Every issue shown and linked. Focus moves to the first invalid control. Count announced.                              |
| Any  | Reset                                     | Baseline                            | Unchanged                        | Issue display returns to restore-time issues only.                                                                    |
| Any  | Clear                                     | Empty root (same root id)           | Unchanged                        | `empty` slot content.                                                                                                 |
| Any  | App saves                                 | Unchanged                           | Unchanged                        | The app persists `applied`.                                                                                           |
| Any  | Restore, malformed input                  | Unchanged                           | Unchanged                        | `{ ok: false }`. The app explains that the saved filter cannot be opened.                                             |
| Any  | Restore, valid                            | Replaced                            | Unchanged                        | Draft shows the saved filter. `dirty` reflects the difference.                                                        |
| Any  | Restore with `apply`, valid               | Replaced, normalized                | Deep copy, revision + 1          | `apply` emitted. Focus does not move. `dirty` is `false`.                                                             |
| Any  | Restore (with or without `apply`), issues | Replaced, restore-time issues shown | Unchanged                        | Issues shown immediately. "Saved filter opened. N conditions need attention." announced.                              |
| Any  | `fields` changes                          | Revalidated                         | Kept; `appliedIssues` recomputed | New restore-time issues (such as a newly retired field) are shown. A stale applied expression is flagged, not re-run. |

A successful Apply normalizes the expression (choice arrays de-duplicated in
order, `-0` stored as `0`). The draft is then replaced by the draft of the
applied expression, so it holds the same normalized values and `dirty` is
`false`. Node ids, order and pending editor state are unchanged, so no
control is remounted and focus stays where it was. When normalization
changed nothing, the draft object is kept. The same holds for the draft of a
`valid` result from `validateQueryExpression`.

Issue display follows one rule. Issues found by restore or by a schema change
(unknown or retired fields, retired options, incompatible operators and
invalid stored values) are shown at once because the user did not cause them.
Issues from the user's own edits, such as a new rule with no value yet, are
shown after the first failed Apply and then update live until the next
successful Apply.

`restore` discards unapplied draft edits. The app confirms with the user
before calling it when `dirty` is `true`.

### Schema changes and the applied expression

A `fields` change can retire or remove a field, an option or an operator that
the applied expression uses. The builder then keeps `applied` and `revision`
unchanged, because they still describe the results on screen, and sets
`appliedIssues` to the issues `validateQueryExpression(applied, fields)`
reports. While `appliedIssues` is non-empty the applied expression is
**stale**:

- The app must not execute it again (for example on refresh or paging) or
  save it. The example disables Save and shows "This filter uses fields that
  changed. Repair and apply it to refresh results."
- The draft shows the same issues at once, so the user repairs it and applies.
  A successful Apply replaces the stale expression and clears
  `appliedIssues`.
- The `apply` event is not emitted by the schema change, and the stale
  expression keeps its type, since it was valid for the schema it was
  applied with.

`appliedIssues` is also bound to the `actions` slot. A schema change that
does not affect the applied expression leaves `appliedIssues` empty.

### Loading, empty, disabled, read-only, and error states

- **Empty.** An empty root group without NOT is valid and applies "no
  conditions", which the app executes as "all records". An empty nested group
  is a `group-empty` issue.
- **NOT on an empty group.** The NOT checkbox is disabled while its group has
  no children, and removing the last child of a negated group sets `not` to
  `false`. Restored input with an empty negated group, including the root,
  reports `group-empty` ("Add a condition to this group or turn off NOT"),
  so an applied expression never contains an empty group with `not: true`.
- **Loading.** The builder has no loading state. While the app runs a query,
  the user can keep editing. The app shows its own pending indicator next to
  the results.
- **Disabled and read-only.** `disabled` wins over `readonly`. Neither
  changes `applied` or the issue list. While `readonly` is `true` (and
  `disabled` is not), each condition renders as static text (field label,
  operator label and formatted value) and each group renders its combinator
  and NOT as text with a summary of its conditions. No form controls, add,
  remove or NOT actions, and no `value` slot editor are rendered, so the
  builder adds no Tab stops of its own (Q7).
- **Errors.** Rule issues are attached to one control per the table above.
  A rule can carry one field or operator issue plus one value issue. Group
  issues are attached to the group.

### Async behavior

The builder is synchronous. Validation, `validate` callbacks and restore do
not await anything. The app associates results with an applied expression by
revision:

```ts
const request = useGhostDataTableServerRequest()
const results = shallowRef<{ revision: number; ids: string[] } | null>(null)

async function onApply({
  expression,
  revision,
}: GhostQueryApplyEvent<typeof fields>) {
  request.begin(revision) // synchronously, before any await
  const ids = await searchIssues(expression)
  if (!request.isLatest(revision)) return // a newer Apply superseded it
  results.value = { revision, ids }
}
```

Trace with two Apply actions that resolve out of order:

1. Apply `Open AND (High priority OR Overdue)`: revision 2, slow request A.
2. Edit to `Open AND Overdue` and Apply: revision 3, fast request B.
3. B resolves first and shows `GV-102` for revision 3.
4. A resolves later. Revision 2 is not the latest, so it is discarded and
   `GV-102` stays.

Draft edits never change the revision, so results stay tied to the applied
expression while the user edits. The results view can show the applied
filter's summary next to the rows, because `applied` and the rows' revision
come from the same Apply.

## Consumer data

- **Field schema.** Read, never mutated. The builder does not make it deeply
  reactive; it reacts to replacement of the `fields` array and of field
  objects in it, and revalidates the draft and `appliedIssues` either way.
  Mutating a field object in place is not detected. `validate` must be
  synchronous and pure.
- **Input to `restore` and `defaultExpression`.** Treated as untrusted
  `unknown`. It is parsed into a new draft; the caller's object is never kept
  or mutated. Extra properties are dropped.
- **Emitted expressions.** Each `apply` payload and the exposed `applied`
  value are frozen deep copies with a fixed key order (`kind`, `id`, then
  node fields), so `JSON.stringify` output is stable and comparable.
- **Identity.** Field ids identify fields; option values identify choices;
  rule and group ids identify nodes. Labels are display only.

### Reference semantics

The app executes expressions. These semantics define what a correct
execution returns, so local matching, a server translation and the
executable example agree. For a record `r` and a rule on field `f`:

- A **group** with `and` matches when every child matches; with `or`, when
  any child matches. An empty group matches every record; only the root can
  be empty in an applied expression, and never with `not: true`. `not: true`
  matches exactly the records the same group without `not` does not match.
- `isMissing` matches when `r[f]` is `undefined` or `null`. `isPresent` is
  its complement.
- Every **value comparison**, including `isNot`, `isNoneOf`, `notEquals` and
  `notContains`, matches only when `r[f]` is present. A missing value never
  matches a comparison (see Q3). Use `isMissing` inside an `or` group, or NOT
  on a group, to include missing values on purpose.
- `isEmpty` matches only `""`. `isNotEmpty` matches a present string other
  than `""`. Whitespace is not trimmed.
- Text comparison case and normalization are the app's choice and must be
  documented by the app. The example compares case-insensitively.
- Date operators compare calendar dates. `between` includes both ends.
  Number `between` includes both ends.

### Missing, empty, zero and false

These values never collapse into one another, in the draft, in the applied
expression or through a save and restore:

| Rule                 | Matches record value | Does not match                |
| -------------------- | -------------------- | ----------------------------- |
| `assignee isMissing` | absent, `null`       | `""`, `"ana"`                 |
| `assignee isEmpty`   | `""`                 | absent, `null`, `"ana"`       |
| `estimate equals 0`  | `0`                  | absent, `null`, `""`, `false` |
| `estimate isMissing` | absent, `null`       | `0`                           |
| `archived is false`  | `false`              | absent, `null`, `0`, `""`     |
| `archived isMissing` | absent, `null`       | `false`                       |

The editors keep them apart as well. Clearing a number input leaves the rule
without a value (`value-required`), never `0`. A yes/no editor has no
selection until the user picks one, and "No" stores `false`. A text rule
with an empty value reports `value-required` and points to "is empty text";
it never stores `""` as an `equals` value.

## Worked example

### Sample issues

| ID     | status | priority | overdue | archived | assignee | estimate | dueDate    |
| ------ | ------ | -------- | ------- | -------- | -------- | -------- | ---------- |
| GV-101 | open   | high     | false   | false    | `"ana"`  | `0`      | 2026-12-20 |
| GV-102 | open   | normal   | true    | absent   | `""`     | `3`      | 2026-11-28 |
| GV-103 | closed | high     | true    | true     | `"ben"`  | `null`   | 2026-11-30 |
| GV-104 | open   | low      | false   | false    | `null`   | `5`      | absent     |
| GV-105 | open   | absent   | false   | false    | `"cy"`   | `2`      | 2026-12-10 |

GV-101 is the open high-priority issue, GV-102 the open overdue issue of
normal priority, and GV-103 the closed high-priority overdue issue.

### `Open AND (High priority OR Overdue)`

The serialized expression the app saves:

```json
{
  "version": 1,
  "root": {
    "kind": "group",
    "id": "g-root",
    "combinator": "and",
    "not": false,
    "children": [
      {
        "kind": "rule",
        "id": "r-status",
        "field": "status",
        "operator": "is",
        "value": "open"
      },
      {
        "kind": "group",
        "id": "g-urgent",
        "combinator": "or",
        "not": false,
        "children": [
          {
            "kind": "rule",
            "id": "r-priority",
            "field": "priority",
            "operator": "is",
            "value": "high"
          },
          {
            "kind": "rule",
            "id": "r-overdue",
            "field": "overdue",
            "operator": "is",
            "value": true
          }
        ]
      }
    ]
  }
}
```

| Step                                                              | Draft      | Applied (revision) | Matching IDs   |
| ----------------------------------------------------------------- | ---------- | ------------------ | -------------- |
| 1. Empty builder                                                  | empty root | `null` (0)         | app shows all  |
| 2. Build the expression above                                     | expression | `null` (0)         | unchanged      |
| 3. Apply                                                          | expression | expression (1)     | GV-101, GV-102 |
| 4. Save: app stores `JSON.stringify(applied)`                     | expression | expression (1)     | GV-101, GV-102 |
| 5. Reload the page, `restore(JSON.parse(saved), { apply: true })` | expression | expression (1)     | GV-101, GV-102 |

After the restore the ids, grouping and values are identical, so the matching
IDs are identical: **GV-101, GV-102** before and after. GV-103 is excluded
because it is closed. GV-104 is open but low priority and not overdue. GV-105
has no priority (missing never matches `is high`) and is not overdue.

If grouping were lost and the rules were read left to right as
`(Open AND High priority) OR Overdue`, GV-103 would wrongly match. A test pins
this: the restored expression must not match GV-103.

### Negated group

`Open AND NOT (Archived is Yes OR Assignee is empty text)`:

```json
{
  "kind": "group",
  "id": "g-hide",
  "combinator": "or",
  "not": true,
  "children": [
    {
      "kind": "rule",
      "id": "r-archived",
      "field": "archived",
      "operator": "is",
      "value": true
    },
    {
      "kind": "rule",
      "id": "r-unassigned",
      "field": "assignee",
      "operator": "isEmpty"
    }
  ]
}
```

| Issue  | Open | Inner group                                                     | NOT inner | Result   |
| ------ | ---- | --------------------------------------------------------------- | --------- | -------- |
| GV-101 | yes  | archived `false`, assignee `"ana"`: no                          | yes       | match    |
| GV-102 | yes  | archived absent: no; assignee `""`: **yes**                     | no        | excluded |
| GV-103 | no   |                                                                 |           | excluded |
| GV-104 | yes  | archived `false`: no; assignee `null` is missing, not empty: no | yes       | match    |
| GV-105 | yes  | no                                                              | yes       | match    |

Expected IDs: **GV-101, GV-104, GV-105**, before and after a save and
restore. If `not` were dropped, the result would be GV-102 only. The
`not: true` flag is stored on the group, so it survives serialization.

### Missing versus `""`, `0` and `false`

Each rule applied alone to the sample issues:

| Rule                 | Expected IDs           |
| -------------------- | ---------------------- |
| `assignee isMissing` | GV-104                 |
| `assignee isEmpty`   | GV-102                 |
| `estimate equals 0`  | GV-101                 |
| `estimate isMissing` | GV-103                 |
| `archived is false`  | GV-101, GV-104, GV-105 |
| `archived isMissing` | GV-102                 |

After a save and restore, `"value": 0`, `"value": false` and the valueless
`isEmpty` and `isMissing` rules are unchanged, so each row's IDs are
unchanged.

### Incomplete date range

The user adds `Due date between` and picks only the start date. The date
editor holds `{ start: '2026-12-01', end: null }`.

1. Applied is still the expression from step 5 (revision 1), showing GV-101
   and GV-102.
2. Apply fails with `value-incomplete` on the rule's "To" input: "Enter both
   dates." Focus moves to that input, and the count is announced.
3. `applied`, `revision` and the results are unchanged. Nothing is emitted.
4. The user picks 2026-12-15 as the end date. The issue clears. Apply
   succeeds at revision 2 with `Due date between 2026-12-01 and 2026-12-15`
   added to the root group: GV-101 (due 2026-12-20) drops out and GV-102
   (due 2026-11-28) drops out, so the result is empty, and the app shows its
   empty state.

A start after the end reports `range-order` instead. Unparseable typed text
in the date input is reported by the date picker as pending, and Apply
reports `value-pending`.

### Retired field and repair

A filter saved last quarter contains a rule on `severity`, which the app has
since retired in favour of `priority`:

```json
{
  "kind": "rule",
  "id": "r-sev",
  "field": "severity",
  "operator": "is",
  "value": "critical"
}
```

It sits second in the `g-urgent` group, between `r-priority` and `r-overdue`.

1. `restore(saved, { apply: true })` returns
   `{ ok: true, applied: false, issues: [{ nodeId: 'r-sev', code: 'field-retired', target: 'field', … }] }`.
   The rule stays second in its group with its stored operator and value.
   Because the schema marks `severity` as retired, its label "Severity" is
   shown. An id missing from the schema entirely reports `field-unknown` and
   shows the raw id.
2. The field control shows "Severity" with the error "Severity is no longer
   available. Choose another field or remove this condition." Its operator
   and value are shown as read-only text, because no editor exists for an
   unavailable field. "Saved filter opened. 1 condition needs attention." is
   announced. Nothing is applied; the app keeps the previous results or, on
   first load, shows "Repair this filter to see results" rather than
   unfiltered rows labelled as the saved filter.
3. **Repair by replacing the field.** The user chooses "Priority" in that
   rule's field control. The operator `is` is kept because `priority`
   supports it. The value `critical` is not a priority option, so it is
   cleared and the value control shows `value-required` (restore-time rules
   keep live display). The user picks "High" and the issue list empties.
4. **Or repair by removing it.** The user activates "Remove condition 2:
   Severity is critical". Focus moves to the remove button of the condition
   now in that position (Overdue), and "Condition 2 removed." is announced.
5. Apply succeeds. The app saves the repaired expression, which no longer
   names `severity`.

An incompatible stored operator (for example `contains` on a choice field)
and a retired choice option follow the same pattern: the rule keeps its
position, the issue is attached to the operator or value control, and Apply
is blocked until the user fixes or removes it.

## Accessibility contract

### Semantics and relationships

- The root is an element with `role="group"` named by the consumer's
  `aria-label` or `aria-labelledby`. Each nested group is an element with
  `role="group"` named through `aria-labelledby` by its visible heading,
  for example "Group 2: Any condition (OR)" or "Group 2: NOT any condition".
- Children are in a list (`<ul>`/`<li>`) so screen readers report the
  number of conditions in a group. The visible "AND"/"OR" connector between
  items is `aria-hidden="true"` because the group name states it once.
- Each rule is an `<li>` containing a `role="group"` named "Condition 2".
  Its field, operator and value controls are named "Field", "Operator" and
  "Value" (or "From"/"To"), shown as visible labels (the `label` part) and
  linked by `aria-labelledby` so names stay correct when consumers restyle
  them. (Amended during implementation: the maintainer chose visible labels
  over a visually hidden default in
  [PR #783](https://github.com/zprue743/ghostvue/pull/783), so a control that
  shows an issue still has a visible label.)
- The combinator is a `GhostRadioGroup` named "Match" with two options. NOT is
  a `GhostCheckbox` labelled by `messages.notLabel`. The root group also offers
  NOT.
- Add and remove actions are native `<button type="button">` elements. Remove
  names include the condition's position and a summary, for example
  "Remove condition 2: Priority is High". A condition's Remove button shows
  the short `removeRuleLabel` text ("Remove") so it fits narrow rules, and
  takes its name from `removeRule` through `aria-label`. The name starts with
  the visible text (WCAG 2.5.3 Label in Name); overrides keep that order.
  (Amended 2026-12-08: the button previously showed the full name.)
- An issue's text is rendered next to its control, which gets
  `aria-invalid="true"` and an `aria-describedby` reference to that text.
  Group issues are referenced by the group element and its Add condition
  button.
- One polite status region per builder announces additions, removals, Apply
  success, Apply failure counts and restore results. It starts empty.

### Keyboard interaction

The builder is a structured form, not a composite widget. There is no roving
tabindex across conditions and no custom shortcut. Every control is its own
Tab stop and keeps the keyboard contract of the primitive it uses.

| Focus                           | Key                     | Result                                                                                                                 |
| ------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Anywhere in the builder         | Tab / Shift+Tab         | Moves in document order: group header (Match, NOT, `itemActions`, Remove group), conditions, Add condition, Add group. |
| Match radio group               | Arrow keys              | Selects All or Any (`GhostRadioGroup` contract). The group name and connectors update.                                 |
| NOT checkbox                    | Space                   | Toggles NOT for the whole group. Disabled while the group is empty.                                                    |
| Field, operator, choice value   | `GhostSelect` keys      | Opens, moves and selects as in the [Select spec](/specs/select). Escape closes only the popup.                         |
| Yes/no value                    | Arrow keys              | Selects Yes or No (`GhostRadioGroup`).                                                                                 |
| Text value                      | Native editing          | Enter performs native implicit submission when the builder is inside a `<form>`.                                       |
| Number value                    | `GhostNumberInput` keys | Arrow Up/Down step; Enter as for text.                                                                                 |
| Date value                      | `GhostDatePicker` keys  | As in the [date picker spec](/specs/date-picker); Enter commits typed text.                                            |
| Add condition / Add group       | Enter / Space           | Appends a condition (or a group with one empty condition) and focuses its Field control.                               |
| Remove condition / Remove group | Enter / Space           | Removes the item and recovers focus as below.                                                                          |

The recommended composition wraps the builder in a `<form>` whose submit
handler calls `apply()` and whose submit button is "Apply filter". Enter in a
text or number value then applies through native implicit submission. The
builder itself never binds Enter, Delete or Escape, so text editing and
popups keep their native behavior.

### Focus behavior

- **Add.** A new condition's Field control receives focus. Add group creates a
  group containing one empty condition and focuses that condition's Field
  control.
- **Remove a condition or group** with focus inside the removed item
  (including its remove button): focus the remove button of the item now at
  the same position in the parent group; else the previous item's remove
  button; else the parent group's Add condition button. This allows repeated
  removal and never drops focus to `<body>`. Activating a remove button
  without focusing it (pointer on some platforms) moves focus the same way
  only if focus was inside the removed item.
- **Duplicate and move.** See
  [Keyboard, focus and announcements](#query-item-actions-accessibility).
- **Failed Apply.** Focus moves to the first invalid control in document
  order unless `apply({ focus: false })` was used. `restore(…, { apply: true })`
  never moves focus.
- **Restore, reset and clear** while focus is inside a node that disappears:
  focus the root group's Add condition button. Focus outside the builder is
  left alone.
- **Field change** keeps focus on the Field control. The operator and value
  controls are replaced in place.
- Focus indicators are visible on every control, using each primitive's
  styling hooks.

### Assistive technology expectations

Entering a group announces its name ("Group 2: Any condition (OR)", list of 2
items). Each condition reads as "Condition 1, group" followed by its labelled
controls, their values and any error description. A Remove button announces
what it removes. The status region announces the outcome of add, remove,
Apply and restore once, without repeating the full expression. Verification
covers NVDA with Firefox and VoiceOver with Safari when the component is
proposed for `stable`, per the
[assistive technology review](../standards/assistive-technology-review.md).

## Rendering and customization

From simplest to most flexible:

1. **Props and messages.** Field schema, operator subsets, labels and all
   component-owned text.
2. **Slots.** `actions` for Apply, Reset and the app's Save button; `value` for
   custom editors; `empty` for the empty root; `itemActions` for controls on
   each condition and nested group.
3. **Styling hooks.** Stable `data-part` values: `root`, `group`,
   `group-header`, `group-name`, `combinator`, `not`, `children`,
   `connector`, `rule`, `field`, `operator`, `value`, `label`, `item-actions`, `remove`, `add-rule`,
   `add-group`, `issue`, `status`. State attributes: `data-combinator="and|or"`
   and `data-negated` on groups, `data-depth` on groups and rules,
   `data-invalid` on rules and groups with shown issues, `data-retired` on a
   rule with an unavailable field, and `data-disabled`/`data-readonly` on the
   root. Consumer `class` and `style` apply to the root.

Wrapper nesting between those parts is not a contract, except that a rule's
`field`, `operator`, `value`, `item-actions` and `remove` cells are direct children of
`rule`.
The headless output carries no visual styles. The executable example adds
minimal CSS for indentation and narrow-width wrapping.

## Environment behavior

### SSR and hydration

Validation and parsing are pure and synchronous, so the server renders the
same draft, the same restore-time issues and the same DOM ids as the client.
DOM ids come from `useGhostId`. Node ids come from the expression; new ids
are minted only on client interaction. When there is no default expression,
or it is malformed, the bootstrap root group gets the fixed id `'root'`
without calling `createId`, so server and client agree. `clear()` keeps the
current root id, and a restored expression keeps its own root id. The
default `createId` never returns `'root'`. The status region renders empty, and
setup and hydration emit nothing and move no focus. With `applyDefault`,
`applied` and `revision: 1` exist on both server and client without an event,
so an app can render the saved filter's results on the server. The app calls
`validateQueryExpression(saved, fields)` itself: for `status: 'valid'` it
executes `result.expression` and passes `applyDefault`; for `needs-repair` it
renders the builder without results and a repair message; for `malformed`
it explains that the saved filter cannot be opened.

### Mobile and touch

All controls are native or existing GhostVue primitives with their own
touch behavior and target sizes. Pickers use the primitives' popups; the date
picker keeps its modal calendar. Conditions wrap so the field, operator and
value controls stack at phone width, and nesting indentation is limited by
`maxDepth`. The virtual keyboard type follows the value editor (`inputmode`
from `GhostNumberInput` for numbers).

## Performance

Expected scale: up to about 50 conditions, nesting up to `maxDepth`, and up
to about 200 fields. Validation is O(nodes) and runs on each draft change.
The schema is not made deeply reactive. The `fields` array is read
shallowly, so replacing the array or any entry in it (`fields[i] = …` on a
reactive array) is tracked, and the field lookup map is rebuilt when the
array or the identity of any entry changes, in O(fields). A field object
mutated in place is not detected, as [Consumer data](#consumer-data)
states. `dirty` compares the draft with the applied
snapshot structurally in O(nodes). Emitted snapshots are frozen so consumers
can cache them by reference. No virtualization is planned; an app with
hundreds of fields can provide a searchable field picker later through a
follow-up, or uses the operator subset to keep lists short.

## Composition

| Need                         | Reused primitive                                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Field, operator, choice      | `GhostSelect` (single); `GhostSelect` with `multiple` for `isAnyOf`                                                |
| Combinator, yes/no           | `GhostRadioGroup`                                                                                                  |
| NOT                          | `GhostCheckbox`                                                                                                    |
| Text value                   | `GhostInput`                                                                                                       |
| Number and number range      | `GhostNumberInput` (two for `between`)                                                                             |
| Date and date range          | `GhostDatePicker` (`selectionMode` `single` or `range`, keyed per operator because the mode is fixed per instance) |
| Labels, descriptions, errors | `GhostField` parts and `GhostVisuallyHidden`                                                                       |
| Add and remove               | Native buttons with the `GhostButton` behavior                                                                     |
| Ids                          | `useGhostId`                                                                                                       |
| Result association           | `useGhostDataTableServerRequest` in the app (guards any monotonic id)                                              |

Date values are stored as ISO strings and converted with `parseDate` for the
date picker, so expressions stay JSON-native. The date editor reads the date
picker's `pending` and `errors` slot state and calls the same pending path as
a custom editor, so half-typed dates block Apply.

Nothing is duplicated from these primitives. The builder adds only the tree,
the draft/applied split, validation and focus recovery. The DataTable is not
coupled to the builder: an app passes the applied expression into its own
server request or local filter, as the example does.

## Test plan

- **Framework-neutral unit tests (model).** Parse and validate every
  operator and value shape; malformed inputs (wrong version, non-group root,
  duplicate ids, non-boolean `not`) are rejected without changing the draft;
  restore-time issues for unknown and retired fields, retired options,
  incompatible operators and invalid stored values keep the rule in place;
  every draft node and applied node is frozen, and writing to one throws in
  strict mode without changing the draft; `-0` becomes `0`; choice arrays
  de-duplicate in order, and after a
  successful Apply of `['high', 'high']` the draft holds `['high']` and
  `dirty` is `false`; each
  `validateQueryExpression` status (`valid`, `needs-repair`, `malformed`) and
  its accompanying values; duplicate field ids and unusable operator lists
  report `field-duplicate` and `field-misconfigured`; repeated choice option
  values, an empty option value `''`, a number `step` of `0`, `-1`, `NaN` or
  `Infinity`, a date `min` or `max` that is not a real `'YYYY-MM-DD'` date, a
  date `min` after `max`, and an active choice field with `options: []` report
  `field-misconfigured` with a development warning, while a retired choice
  field with `options: []` reports only `field-retired`; a schema change that
  removes a field used by `applied` fills `appliedIssues` without changing
  `applied`; an empty negated group reports `group-empty` and the NOT control is disabled
  while a group is empty; composable edit methods
  never mutate a previous draft; `addRule` and `addGroup` return `null` for
  an unknown group id, while disabled or read-only and (for `addGroup`) at
  `maxDepth`, without changing the draft; with `disabled` or `readonly` passed
  as a ref, every other edit method leaves the draft unchanged and edits work
  again once the ref turns `false`, while `apply`, `restore`, `reset` and
  `clear` keep working; `removeNode(draft.root.id)` called directly on the
  composable leaves the draft, including the root id and its children,
  unchanged and warns in development; `JSON.stringify`
  then `JSON.parse` then restore yields an identical expression. A
  reference matcher in the test fixtures runs every worked example: `Open AND
(High priority OR Overdue)` matches GV-101 and GV-102 before and after the
  round trip and never GV-103; the negated group matches GV-101, GV-104 and
  GV-105 and loses nothing on round trip; each missing, empty, zero and false
  row matches its listed IDs.
- **Vue behavior tests.** Draft edits do not change `applied` or emit; a
  failed Apply keeps `applied`, `revision` and emits nothing; a successful
  Apply emits a frozen copy and increments `revision`; refresh Apply emits;
  the incomplete date range blocks Apply; the retired-field repair by
  replacement and by removal; field change keeps or clears operator and
  value as specified; `fields` replacement, and replacing one entry of a
  reactive `fields` array (for example marking a used field `retired`),
  revalidates `issues` and `appliedIssues` without changing `applied`; reset,
  clear and restore baselines; `createId` collisions;
  consumer schema and restore input are not mutated; `maxDepth`; disabled and
  read-only, including that toggling either prop reaches the composable so
  `addRule` returns `null` and later edits work again; message overrides and
  locale change.
- **Custom editor.** A test editor in the `value` slot receives the narrowed
  field and current value, its `setValue` updates the draft, `setPending`
  blocks Apply with `value-pending`, and an incompatible value from it is
  still rejected on Apply.
- **Browser tests (Playwright).** Press every documented key; assert real
  focus with `toBeFocused()` after add, after removing first, middle and last
  conditions and groups (including the last item of a group), after a failed
  Apply and after restore; assert `aria-invalid`, descriptions, group names and
  list counts; run axe with the builder empty, populated, invalid and with a
  picker open; narrow-width layout; RTL.
- **Out-of-order results.** In the executable example, resolve two applied
  requests in reverse order and assert only the latest revision's IDs render.
- **SSR and hydration.** Render a default expression with a retired field on
  the server; hydrate with identical markup, issues and ids, no warnings, no
  emitted events and no focus change; two instances on a page have distinct
  DOM ids. Render a builder with no default expression and a `createId` that
  returns random values; the server and the hydrated client both have root
  id `'root'`, `createId` is not called, and there is no hydration mismatch.
- **Type tests.** `defineQueryFields` keeps literal ids; narrowing on
  `rule.field` narrows `operator` and `value`; the `value` slot's `field` and
  `setValue` narrow by field type; after `slot.fieldId === 'assignee'`,
  `slot.setValue(123)` fails to compile; on the `priority` field
  `setValue('urgent')` fails and `setValue(['high'])` compiles; a date field
  accepts `{ start: '2026-12-01', end: null }` and rejects `{ min: 1, max: 2 }`;
  no field accepts a `GhostQueryStoredValue` from `setValue`. Negative type tests reject a number value
  on a text field, `isAnyOf` on a boolean field, `null` as a value, an empty
  `operators` list and `contains` in a choice field's `operators`. On the
  exposed and composable `draft` and `applied`, on the `apply` payload and on
  the slot's `rule`, writes such as `draft.root.not = true`,
  `draft.root.children.push(…)`, assigning a rule's `field`, and
  `value.start = …` on a date range fail to compile, while narrowing on
  `field` and `operator` still narrows `value` and a read-only applied
  expression is still assignable to `GhostQueryExpression<Fields>`. For an
  active choice field with `options: []`, `GhostQueryRule` rejects every rule,
  including `{ operator: 'is' }` without `value`, `{ operator: 'is', value: 'x' }`
  and `{ operator: 'isMissing' }`; on a field with options, `is` without
  `value` is rejected and `isMissing` with no `value` compiles.

## Documentation plan

- A component page `docs/components/query-builder.md` with generated props,
  events and slots tables, the exposed members table and the issue codes.
- **Executable example** `examples/query-builder/issue-triage.vue`, headless,
  using public imports only. It defines the sample fields and issues above,
  wraps the builder in a form with Apply, Reset and a separate Save button,
  stores saved filters in memory, reopens one with `restore(…, { apply:
true })` and shows the same IDs, includes a person picker through the
  `value` slot, and applies results with a revision guard and a simulated
  delay that can resolve out of order. A second saved filter contains the
  retired `severity` rule to show repair. The example's local matcher
  implements the [reference semantics](#reference-semantics) for its own
  fields and is labelled as example code, not a GhostVue API, until
  `matchQueryExpression` ships and replaces it
  ([expression matcher amendment](#query-matcher-amendment)).
- Guide sections: draft versus applied, saving and restoring, repairing a
  saved filter, missing versus empty, writing a server translation, custom
  editors, keyboard and focus, and the out-of-order results pattern.
- A playground exercise covering every field type, nested and negated
  groups, and a retired field.

## Compatibility and release impact

The proposal adds new exports to `@ghostvue/vue` and changes no existing
component. Each implementation step adds a Changeset for `@ghostvue/vue`,
regenerated manifests and API docs. The manifest starts as `experimental`.

The serialized expression is a durable contract because apps persist it.
`version: 1` is part of every expression. A later version must restore
version 1 expressions with the same meaning; `restore` reports
`unsupported-version` for a newer version rather than guessing. Adding
operators or field types is additive. Renaming an operator, changing a value
shape or changing [reference semantics](#reference-semantics) is breaking.

### Package boundary

Everything lives in `@ghostvue/vue`: the pure model (parsing, validation,
id minting and snapshots, as framework-neutral TypeScript with no Vue
import), the component and the types. It depends only on existing
`@ghostvue/vue` primitives and adds no runtime dependency. `@ghostvue/themes`
gains nothing in the first slice and must not be required. The example lives
under the unpublished `examples/` tree. No application concern (fetching,
persistence) enters a package. Local row evaluation does, as
`matchQueryExpression` ([expression matcher amendment](#query-matcher-amendment)),
and the opt-in recipe stylesheet lives in `@ghostvue/themes`
([themed recipe amendment](#query-builder-themed-recipe-amendment)).

## Implementation gate

Approval of this spec on `master` releases the first implementation step.
Each later step starts when the previous one has merged into `master`.

1. **Expression model.** Field schema types, `defineQueryFields`,
   `validateQueryExpression`, `useGhostQueryBuilder` with the draft/applied
   split, tree edits, Apply validation, restore and serialization, with the
   model unit tests and type tests.
2. **Editor structure.** `GhostQueryBuilder` rendering groups and
   conditions, AND/OR, NOT, add and remove, names, keyboard and focus
   recovery, the status region, the text value editor and the `value` slot,
   with behavior, browser, SSR and type tests, manifest and API docs.
3. **Typed value editors.** Choice, yes/no, date (including range) and
   number editors with their tests.
4. **Runnable example and guide.** The issue-triage example, guide sections,
   playground coverage, and the browser checks for keys, focus, axe and
   out-of-order results.

These implementation steps are tracked by the maintainers rather than as
public issues, so this PR adds no `implementationGates` entry to
`.github/release-scope.json`. If a step is opened as a public issue, its
gate entry maps this prerequisite to `query-builder`.

## Open architectural questions

**Resolved 2026-12-04.** The maintainer approved the **recommended** option
for each decision below, including (a) for Q7. The alternatives stay listed
as the record of what was considered.

1. **Q1. Save stores the applied expression.** The app's Save reads
   `applied`, so a saved filter always passed validation and matches the
   results on screen. Save is unavailable while `appliedIssues` is non-empty. When `dirty` is `true` the example labels Save "Save
   applied filter" and offers Apply first. Alternative: save the draft,
   which could store an invalid or never-run filter.
2. **Q2. The composable owns behavior; the component owns DOM concerns.**
   `useGhostQueryBuilder` follows the canonical headless pattern and exposes
   state and tree edits only. Names, issue relationships, focus recovery and
   announcements stay in `GhostQueryBuilder`, so custom markup built on the
   composable must provide them. Alternative: also export DOM helpers for
   focus recovery, which would grow the first slice's public surface.
3. **Q3. Missing values never match a value comparison,** including negative
   ones (`isNot`, `notEquals`). This matches SQL and most search back ends,
   so local and server execution agree. NOT on a group is the strict
   complement and does include missing values, as GV-104 shows.
   Alternative: treat missing as "not equal", which differs from SQL.
4. **Q4. No reordering in the first slice.** Logic does not depend on order
   within a group, and restored order is preserved. Move up/down actions can
   follow with their own focus contract. **Settled 2026-12-27:** see the
   [Duplicate and move amendment](#query-item-actions-amendment).
5. **Q5. Editor customization through one `value` slot** chosen by
   `field.editor`, rather than an editor-component map prop. A slot works
   through nested groups through the root, types its bindings per field and
   adds no registry.
6. **Q6. Headless only in the first slice.** A themed recipe follows as a
   separate proposal once the headless parts are stable. **Settled
   2026-12-06:** an opt-in recipe stylesheet, not a themed wrapper; see the
   [themed recipe amendment](#query-builder-themed-recipe-amendment).
7. **Q7. What `readonly` renders.** The `readonly` prop promises focusable,
   non-editable controls, but `GhostCheckbox`, `GhostRadioGroup` and
   `GhostSelect` offer only `disabled`, and the checkbox spec rejects a
   read-only state. Options: (a) read-only renders each condition as static
   text plus a summary, with no form controls; (b) read-only uses `disabled`
   controls, accepting that they leave the Tab order and may be skipped by
   screen readers in forms mode; (c) amend those primitives with a read-only
   state in a separate change first. Recommended: (a), which changes no other
   component. **Decided: (a).**

## Approval {#approval}

Approved by @zprue743 on 2026-12-04 in
[PR #768](https://github.com/zprue743/ghostvue/pull/768), at the revision
that PR merged. Decisions Q1–Q6 take the option described in
[Open architectural questions](#open-architectural-questions), and Q7 takes
option (a): read-only renders static text with no form controls. This is
design approval of the public API only. It releases the first step of the
[implementation gate](#implementation-gate) and is not merge approval of any
implementation.

## Expression matcher amendment (approved) {#query-matcher-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-06; target 0.6.0.** This reverses the
> "general row evaluator" [non-goal](#non-goals): `@ghostvue/vue` exports a
> tree-shakable `matchQueryExpression` that implements the
> [reference semantics](#reference-semantics) for local data. Fetching,
> persistence and server translation stay the app's.

Every app that filters records in the browser wrote the same matcher from
the reference semantics, and the test fixtures and the executable example
each carry their own copy, which have already drifted (the test copy does
not treat an empty OR root as matching every record). Shipping the tested
matcher keeps every local runner on one definition of what an expression
means.

### API {#query-matcher-api}

```ts
type GhostQueryPositiveTextOperator = 'equals' | 'contains' | 'startsWith'

interface GhostQueryMatchOptions<
  Fields extends GhostQueryFields,
  R extends object,
> {
  /**
   * Reads a field's value from a record. Default: the record's own property
   * named by the field id (`Object.hasOwn`), otherwise `undefined`, so a
   * field id such as `constructor` never reads the prototype. Returning
   * `undefined` or `null` means missing. Use it for nested data or to turn a
   * `Date` into `'YYYY-MM-DD'`.
   */
  getValue?: (record: R, fieldId: Fields[number]['id']) => unknown
  /**
   * Compares two present strings for a positive text operator.
   * Default: case-insensitive, `toLowerCase()` on both sides, no trimming.
   * `notEquals` and `notContains` are always the exact complement of
   * `equals` and `contains` on a present string.
   */
  compareText?: (
    recordText: string,
    ruleText: string,
    operator: GhostQueryPositiveTextOperator,
  ) => boolean
}

function matchQueryExpression<
  Fields extends GhostQueryFields,
  R extends object,
>(
  expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>> | null,
  record: R,
  options?: GhostQueryMatchOptions<Fields, R>,
): boolean
```

| Export                           | Kind     | Contract                                                                                           |
| -------------------------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `matchQueryExpression`           | Function | Pure, synchronous. Returns whether one record matches an expression under the reference semantics. |
| `GhostQueryMatchOptions`         | Type     | The options above.                                                                                 |
| `GhostQueryPositiveTextOperator` | Type     | The operators `compareText` receives.                                                              |

### Behavior {#query-matcher-behavior}

- **`null` matches every record**, so passing the builder's `applied` value
  (`builder.applied.value` from `useGhostQueryBuilder`, or `applied` from the
  component's exposed members) works before the first Apply. An empty root
  matches every record whatever its combinator.
- It follows the [reference semantics](#reference-semantics) and the
  [missing, empty, zero and false](#missing-empty-zero-and-false) table
  exactly, including Q3: a missing value matches no value comparison, NOT on
  a group is the exact complement.
- **Value types.** Choice operators match only a `string` record value and
  compare with `===`; boolean `is` matches only a `boolean`. An array record
  value (a multi-value field) is wrong-typed for every operator. Number
  operators match only a finite `number`. Date operators match only a valid
  ISO calendar date string `'YYYY-MM-DD'` (the `parseIsoDate` check the
  model already uses), compared as calendar dates; a date-time string such
  as `'2026-12-10T08:00:00Z'` or an impossible date such as `'2026-13-45'` is
  wrong-typed. Use `getValue` to convert other date shapes. A present value
  of the wrong type for the operator matches no value comparison, including
  the negative ones (`isNot`, `isNoneOf`, `notEquals`, `notContains`), as a
  missing value does. This is deliberately stricter than the earlier test
  and example matchers, which returned `true` for a negative operator on a
  wrong-typed value: a type mismatch is a data error, and treating it like
  missing keeps local results aligned with a typed server column.
- **Text.** Text operators match only a string. `compareText` decides
  `equals`, `contains` and `startsWith`; the matcher derives `notEquals` and
  `notContains` as their complement on a present string, so a custom
  comparison cannot break the semantics. `isEmpty` and `isNotEmpty` never call it.
- **Trusted input.** It expects an expression from the builder (`applied` or
  an `apply` payload) or from `validateQueryExpression`, and does not
  validate. Apps run untrusted input through `validateQueryExpression`
  first.
- **Package boundary.** It lives with the framework-neutral expression model
  (no Vue import) and adds no runtime dependency. Apps that do not import it
  pay no bundle cost. It does not filter arrays, sort, fetch or translate to
  a query language; `records.filter((r) => matchQueryExpression(e, r))` is
  the intended use.

### Evidence {#query-matcher-evidence}

- Unit tests run every [worked example](#worked-example) against the
  exported function, including the negated group, the missing, empty, zero
  and false table, both `between` forms, an empty OR root, `null`, a
  wrong-typed value under each negative operator, a date-time string, an
  array value and a field id that names a prototype property.
- Type tests: `getValue` receives the schema's field ids; the record type is
  inferred and an interface type (not only a `Record`) is accepted;
  `compareText` receives only the three positive operators.
- The test-local matcher and the issue-triage example's matcher are deleted
  and both use the export.
- The bundle budget for `@ghostvue/vue` is measured with and without an
  import of the matcher, and the export gets its own entry; a minor
  Changeset for `@ghostvue/vue`. The guide's
  [Match records](/components/query-builder#matching) section, which today
  says GhostVue ships no such function, is rewritten around the export, and
  its server translation section points to the matcher as the local
  reference.

## Themed recipe stylesheet amendment (approved) {#query-builder-themed-recipe-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-06; target 0.6.0.** The maintainer chose
> an opt-in recipe stylesheet in `@ghostvue/themes` for each headless
> composite (Gantt, board and query builder) rather than themed wrapper
> components, in the order Gantt, board, query builder. This settles
> [Q6](#open-architectural-questions) and the matching
> [non-goal](#non-goals): there is still no themed `GhostQueryBuilder`
> component, but there is a themed recipe for the headless one. The query
> builder's recipe comes last, after the themed query builder examples
> land. Nothing in the approved public API above changes.

### Contract {#query-builder-recipe-contract}

- **File.** Source `packages/themes/src/ghost-query-builder.css`, published
  as `@ghostvue/themes/recipes/query-builder.css`. It is opt-in: it is not
  concatenated into `default.css` and the all-in `@ghostvue/themes` import
  does not load it, so apps that already style the builder see no change
  until they import it. It needs a palette and `base.css`, as every recipe
  does.
- **Opt-in build path.** `copy-css.mjs` already publishes every
  `src/ghost-*.css` file to `dist/recipes/`. The Gantt recipe, which ships
  first, introduces the opt-in list: an opt-in recipe stays out of
  `themesCssImports` in `packages/vue/registry/primitives.registry.json`
  (which composes `default.css`) and is listed where
  `themes-css-imports.test.ts` excludes it from its every-recipe check. This
  recipe adds one entry.
- **No new API.** No component, export, prop, slot, part or attribute is
  added. The recipe styles only the documented
  [styling hooks and state attributes](#rendering-and-customization), so
  wrapper nesting between parts stays private.
- **Scope.** As in the other recipes, every selector starts at a theme scope
  (`.ghost-theme` or `.ghost-themed-scope`) followed by the root's
  `ghost-query-builder` class, which the root already renders; this
  amendment makes it a documented, stable hook. The builder scopes on a class
  where Gantt and board use `data-ghost-*` attributes because its root has no
  such attribute; the class names no themed wrapper. Outside a theme scope
  the recipe does nothing. Select and popover content that portals out is
  themed by its own recipe, not by this file.
- **Cascade.** Every rule sits in the `ghostvue-theme` layer and every
  complete selector is wrapped in `:where()`, so any consumer rule wins and
  an app's existing builder CSS keeps working when it adds the import.
- **Tokens.** Colors read semantic tokens only, so color modes and every
  `defineTheme` palette apply without mode branches. Sizes read `space.*`,
  `radius.*` and `control.size.*`, so `data-ghost-density` changes the
  indentation and row spacing. Group indentation and the connector use
  logical properties so `dir="rtl"` mirrors. Under `forced-colors: active`,
  nesting, negated groups and invalid rules stay distinguishable without
  relying on fill color.
- **Every state is visible.** `data-depth` indents and frames groups,
  `data-negated` and `data-combinator` mark the group header, `data-invalid`
  and the `issue` part show errors next to their rule, `data-retired` marks a
  rule that needs repair, and `data-disabled` and `data-readonly` on the root
  read as unavailable without dimming text below contrast.
- **Narrow layouts.** A rule's field, operator and value wrap onto separate
  lines below a container width, and deep nesting reduces its indent so the
  page never scrolls horizontally at 390 CSS pixels.
- **Built-in controls.** The field and operator selects, value editors and
  the Add condition, Add group and Remove buttons are themed by the
  standalone recipe classes those controls carry (separate prerequisite
  work), so `query-builder.css` does not restyle buttons, selects or inputs.
  (Updated 2026-12-07: that prerequisite has landed. Add condition, Add
  group and Remove are `ghost-button`s with `data-tone="neutral"`, and the
  Field, Operator and choice Value triggers carry `ghost-select-trigger`.)
  (Updated 2026-12-24, additive: `query-builder.css` paints Add condition,
  Add group and both Remove buttons as neutral outline buttons, with a
  transparent fill, the `action.neutral.border` border and
  `action.neutral.bg` text, set only through the button recipe's
  zero-specificity `--ghost-button-*` inputs, so per-row controls never
  outweigh the app's own Apply and a consumer rule still wins.)

### Evidence {#query-builder-recipe-evidence}

- Visual reference tests of the issue-triage fixture with the recipe at each
  density, in light and dark, at 1280 and 390 CSS pixels, in `dir="rtl"` and
  under forced colors, with a negated nested group, an invalid rule, a
  retired field and the read-only state.
- An axe scan of the themed builder.
- A layout test that a date condition's input and calendar button share a
  row, with the label above, in the one-date and `between` editors at 1280
  and 390 CSS pixels and in `dir="rtl"`.
- A test that a consumer rule with a single class selector overrides a
  recipe declaration.
- A bundle budget entry for `recipes/query-builder.css`, and a minor
  Changeset for `@ghostvue/themes`.
- Docs: the guide's themed examples use the recipe instead of their own CSS,
  and the consumer CSS stays documented as the path for apps that do not use
  `@ghostvue/themes`.

## Query value additions amendment (approved) {#query-values-amendment}

> [!NOTE]
> **Approved 2026-12-25** by @zprue743 in [PR
> #1111](https://github.com/zprue743/ghostvue/pull/1111). All three parts are
> implemented. The approval covers the three contracts below, not the
> [ideas left on hold](#query-values-on-hold).

### What was considered {#query-values-considered}

Thirteen query builder ideas were reviewed together, because approving them one
by one would grow every filter past what its users need. None of them is a
defect. Three are recommended, because an app cannot add them from outside
without losing validation or saved filters:

1. [Choices the app loads later](#query-partial-options), such as people or
   projects.
2. [Relative dates](#query-periods), such as "the last 7 days".
3. [Lists on a record](#query-tag-operators), such as an issue's labels.

All three are opt-in per field. A schema that uses none of them keeps today's
operators, editors, types and saved filters.

**Size.** Measured in one prototype that held all three, gzip:

| Entry                  | Today    | Prototype | Budget   |
| ---------------------- | -------- | --------- | -------- |
| `GhostQueryBuilder`    | 56.27 kB | 56.74 kB  | 59.10 kB |
| `matchQueryExpression` | 1.03 kB  | 1.17 kB   | 1.20 kB  |
| `resolveQueryPeriod`   | —        | 0.77 kB   | new      |

Only apps that import `resolveQueryPeriod` load it. The `@ghostvue/vue` total
goes over its budget together with the
[data grid additions](/specs/data-grid#grid-cell-entry-considered), which list
it. Each change stays within 0.1 kB of this table, or explains why not.

### New operators are never on by default {#query-listed-operators}

A field without `operators` offers every operator of its type. The four new
operators below are the exception: **a field has them only when its `operators`
list names them.** The filters, server translators and exhaustive `switch`
statements that exist today therefore never meet one after an upgrade.

`GhostQueryOperatorsByType` keeps describing the default operators. The two new
unions, `GhostQueryPeriodOperator` and `GhostQueryTagOperator`, are accepted in
the `operators` of date and choice fields, and expressions typed from such a
schema include them. `during` takes a `GhostQueryPeriod` in those types, and the
list operators take a non-empty list of option values.

Types for any schema (`GhostQueryExpression` without its type argument) keep the
default operators only. A server helper typed that way rejects an expression
from a schema that names a new operator, which points to the translator that has
to learn it. It is then typed with the schema:
`GhostQueryExpression<typeof fields>`. `matchQueryExpression` accepts an
expression from any schema, so its parameter type is widened.

`version` stays `1`, since
[adding operators is additive](#compatibility-and-release-impact). An older
release of the app that opens a filter with a new operator reports
`operator-incompatible` and does not apply it. An older `matchQueryExpression`
matches nothing for it, which a NOT group turns into everything, so input from
elsewhere goes through `validateQueryExpression` first, as today.

### Choices the app loads later {#query-partial-options}

#### Today's behavior {#query-partial-options-today}

A choice field lists all of its options. An empty list makes the field
`field-misconfigured`, and a stored value that is not listed is `value-invalid`.
Both block Apply. An app with thousands of people has to load all of them first,
or use a text field with a custom editor and lose "is any of" and labels.

#### Contract {#query-partial-options-contract}

```ts
type ChoiceField = GhostQueryFieldBase & {
  type: 'choice'
  options: readonly GhostQueryChoiceOption[]
  /**
   * `options` holds only the choices known so far, and may be empty.
   * @default false
   */
  partialOptions?: boolean
}
```

With `partialOptions: true`:

- **Any non-empty string is a valid value.** One that is not in `options`
  applies, restores and saves without an issue. An option marked `retired` still
  reports `option-retired`.
- **Labels follow `options`.** An unlisted value shows as stored in the select,
  the names of Remove buttons and read-only text, until the app adds its option.
  Adding options never changes the draft, the applied expression or its events.
- **Changing the field** still clears a value that the new field's `options`
  does not list. A priority `high` must not become a person called `high`.
- **Types.** The value type is `string`, not the union of the listed values.
- **The builder requests nothing.** It has no loader, loading state or search.
  With the built-in select the user picks from `options`. For search, the app
  renders a `GhostCombobox` in the [`value` slot](#value-editor-customization),
  loads what the user types, and adds each picked option to `options`, so that
  its label shows everywhere. After a restore it does the same for the ids in
  the filter.
- **The app checks the ids.** The builder cannot tell a deleted person from one
  not loaded yet. The server that runs the filter decides what an unknown id
  means.

A failed or slow request is the app's to show, inside its editor. A search text
that is not a choice yet is reported with `setPending`, so Apply cannot use the
previous choice without notice.

### Relative dates {#query-periods}

#### Today's behavior {#query-periods-today}

Date operators compare with fixed dates. A saved filter "due this week" is wrong
the week after.

#### Contract {#query-periods-contract}

One new date operator, `during`, whose value is the id of a period:

```ts
type GhostQueryPeriodOperator = 'during'

type GhostQueryPeriod =
  | 'today'
  | 'yesterday'
  | 'tomorrow'
  | 'last7Days'
  | 'last30Days'
  | 'next7Days'
  | 'next30Days'
  | 'lastWeek'
  | 'thisWeek'
  | 'nextWeek'
  | 'lastMonth'
  | 'thisMonth'
  | 'nextMonth'
  | 'lastQuarter'
  | 'thisQuarter'
  | 'lastYear'
  | 'thisYear'

type DateField = GhostQueryFieldBase & {
  type: 'date'
  // …
  /** Periods to offer, in order. @default every period, in the order above */
  periods?: readonly [GhostQueryPeriod, ...GhostQueryPeriod[]]
}

/** The first and last calendar date of a period. Both are included. */
function resolveQueryPeriod(
  period: GhostQueryPeriod,
  options: {
    /** `'YYYY-MM-DD'` */
    today: string
    /** 0 is Sunday. @default 1 (Monday) */
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  },
): { start: string; end: string }

interface GhostQueryMatchOptions<Fields, R> {
  // …
  /** Dates of a period. Required to match an expression with a `during` rule. */
  resolvePeriod?: (period: GhostQueryPeriod) => { start: string; end: string }
}
```

```ts
const fields = defineQueryFields([
  {
    id: 'due',
    label: 'Due',
    type: 'date',
    operators: ['on', 'between', 'during', 'isMissing'],
    periods: ['today', 'thisWeek', 'nextWeek', 'thisMonth'],
  },
])

const today = todayFor(user.timeZone) // the app decides, for example '2026-12-25'
const resolvePeriod = (period: GhostQueryPeriod) =>
  resolveQueryPeriod(period, { today })
const visible = issues.filter((issue) =>
  matchQueryExpression(applied, issue, { resolvePeriod }),
)
```

- **The expression keeps the period, not dates.**
  `{ operator: 'during', value: 'thisWeek' }` is what `apply` emits and what is
  saved. Whoever runs the filter resolves it then, so the same filter gives
  other records tomorrow. The builder does not re-emit when the day changes. The
  app runs the filter again.
- **The app says what today is.** It depends on a time zone that neither the
  builder nor a server can guess, so there is no default. One value per run
  keeps all records on the same day. A server translates with the same function,
  or in its own language from the table below.
- **The first day of the week is a number**, not taken from a locale, so that a
  browser and a server agree.
- **Matching** is that of `between`, both ends included. `matchQueryExpression`
  throws a `TypeError` when it reaches a `during` rule without `resolvePeriod`.
  Matching nothing would hide the mistake, and turn into every record under NOT.
- **Editor.** A select of the periods. The value is required, and a new rule
  starts without one. A value that is no known period is `value-invalid`. A
  known period that `periods` leaves out stays valid and stays shown while
  selected. The field's `min` and `max` limit dates that a user types and do not
  apply to periods.
- **`periods`** follows the rules of `operators`: unknown and repeated entries
  are dropped with a development warning, and a list with none left makes the
  field `field-misconfigured`.
- **Changing the operator** between `during` and another date operator clears
  the value and any pending text, because a date is not a period.
- **Text.** The operator reads "is within". `messages.value` receives the period
  id for a date field and returns "today", "the last 7 days", "this week" and so
  on in English.
- **Errors.** `resolveQueryPeriod` throws a `RangeError` for an unknown period,
  a `today` that is not a calendar date, or a `weekStartsOn` outside 0–6.

Resolved for Friday 2026-12-25 with weeks from Monday:

| Period                    | Start                      | End                        |
| ------------------------- | -------------------------- | -------------------------- |
| `today`                   | 2026-12-25                 | 2026-12-25                 |
| `yesterday` / `tomorrow`  | 2026-12-24 / 2026-12-26    | the same day               |
| `last7Days`               | 2026-12-19                 | 2026-12-25, today included |
| `last30Days`              | 2026-11-26                 | 2026-12-25                 |
| `next7Days`               | 2026-12-25, today included | 2026-12-31                 |
| `next30Days`              | 2026-12-25                 | 2027-01-23                 |
| `lastWeek`                | 2026-12-14                 | 2026-12-20                 |
| `thisWeek`                | 2026-12-21                 | 2026-12-27                 |
| `nextWeek`                | 2026-12-28                 | 2027-01-03                 |
| `lastMonth` / `nextMonth` | 2026-11-01 / 2027-01-01    | 2026-11-30 / 2027-01-31    |
| `thisMonth`               | 2026-12-01                 | 2026-12-31                 |
| `lastQuarter`             | 2026-07-01                 | 2026-09-30                 |
| `thisQuarter`             | 2026-10-01                 | 2026-12-31                 |
| `lastYear` / `thisYear`   | 2025-01-01 / 2026-01-01    | 2025-12-31 / 2026-12-31    |

**Not included.** "Overdue" has no first day. The app offers it as a boolean
field as the [worked example](#worked-example) does, for example computed in
`getValue`. A record with a time is turned into a calendar date in `getValue`,
in the same time zone as `today`.

### Lists on a record {#query-tag-operators}

#### Today's behavior {#query-tag-operators-today}

Choice operators compare one string. A record value that is a list, such as
`labels: ['bug', 'ui']`, is wrong-typed and matches nothing, including the
negative operators.

#### Contract {#query-tag-operators-contract}

```ts
type GhostQueryTagOperator = 'includesAny' | 'includesAll' | 'includesNone'
```

They are choice operators. The value and its editor are those of `isAnyOf`: a
multiple select and a non-empty list of option values.

| Operator       | English text       | Matches when the record's list | `['bug', 'ui']` against `bug, api` | `[]` | missing |
| -------------- | ------------------ | ------------------------------ | ---------------------------------- | ---- | ------- |
| `includesAny`  | "includes any of"  | holds at least one value       | yes                                | no   | no      |
| `includesAll`  | "includes all of"  | holds every value              | no                                 | no   | no      |
| `includesNone` | "includes none of" | holds none of the values       | no                                 | yes  | no      |

- **An empty list is present.** It matches `includesNone` and `isPresent`. A
  missing list matches only `isMissing`, like every other field
  ([reference semantics](#reference-semantics)).
- **Wrong types match nothing:** a single string, or a list with anything other
  than strings. `isAnyOf` and the other choice operators still do not accept
  lists.
- **One kind of value per field.** A field over a list names the three operators
  and `isMissing` or `isPresent`, and leaves out `is` and `isAnyOf`.
- **Changing the operator** between these three and `isAnyOf` or `isNoneOf`
  keeps the selected values.

### Accessibility {#query-values-accessibility}

There is no new keyboard behavior. Both editors are the selects that the builder
already uses, with the rule's label, description and invalid state. A custom
combobox binds `controlProps`, as [custom editors](#value-editor-customization)
do today. Announcements do not change.

### Invariants and evidence {#query-values-evidence}

| Invariant                                                                                              | Violating example                                                   | Evidence                                                                                                  |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| A schema without the new options keeps its operators, types and results.                               | A server translator meets `during` after an upgrade.                | The existing model, matcher and component tests, unchanged; type fixture                                  |
| An unlisted value on a `partialOptions` field applies, and survives save and restore.                  | Restoring a filter by person needs repair until people have loaded. | Unit: apply, restore, `validateQueryExpression` with empty `options`                                      |
| Adding the option later changes labels only.                                                           | `apply` or a draft event fires, or the open editor remounts.        | Component: add an option while the rule has focus                                                         |
| Without `partialOptions`, unlisted values and empty lists still block.                                 | A typo in a saved filter applies.                                   | Existing tests, unchanged                                                                                 |
| A combobox in the `value` slot searches, picks several people, and cannot lose typed text.             | Apply uses the old person while a new name is half typed.           | Browser: example with a delayed and a failed request                                                      |
| Each period resolves as in the table, in any host time zone.                                           | `thisWeek` starts a day early in Chicago.                           | Unit: the table, month ends, leap day, year change, Sunday start, three host time zones                   |
| The example above compiles: an expression with `during` goes from `apply` into `matchQueryExpression`. | The matcher rejects its own builder's expression.                   | Type fixture                                                                                              |
| Changing a rule from a choice field to a `partialOptions` field clears an unlisted value.              | "Priority is high" becomes "Assignee is high" and applies.          | Unit and component                                                                                        |
| A saved `during` rule holds the period id.                                                             | A saved "this week" holds the dates of the week it was made.        | Unit and component                                                                                        |
| A `during` rule without `resolvePeriod` throws.                                                        | A NOT group shows every record.                                     | Unit                                                                                                      |
| Lists match as in the table, and `includesNone` does not match a missing list.                         | An issue without a `labels` value shows for "includes none of bug". | Unit: every cell of the table, and each under NOT                                                         |
| Server and client render the same rule text.                                                           | Period text depends on the clock.                                   | SSR fixture                                                                                               |
| Screen readers read the new operators and the period select with their labels.                         | The select is announced without its rule.                           | Manual: NVDA with Firefox and VoiceOver with Safari, before the additions are called stable; not yet done |

**Already observed.** The prototype produced the period table above and the list
results, and accepted and rejected the values as written here. The existing
query builder tests passed on it unchanged. The combobox editor and the new
types were not tried.

### Ideas left on hold {#query-values-on-hold}

The approval of this amendment does not cover these. Each needs its own decision. The
[Duplicate and move amendment](#query-item-actions-considered) decided the rows about
duplicating, turning off, collapsing, reordering, chips, adapters and plain language.

| Idea                                                                  | Why it waits                                                                                                                                                                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| More operators (ends with, pattern, not between, field against field) | Not between is NOT on a group. Patterns differ between databases and can be slow to run. Comparing two fields changes the shape of a rule.                                                                                  |
| Operators defined by the app                                          | The builder could not validate or match them. A boolean field computed in `getValue` covers most cases.                                                                                                                     |
| Times and time zones                                                  | A date-time field needs its own editor and rules. `getValue` turns a time into a calendar date today.                                                                                                                       |
| Duplicating a rule                                                    | It saves a few presses. It can come later without changing saved filters.                                                                                                                                                   |
| Turning a rule off                                                    | It needs a new member in saved rules. A translator that does not know it would run the rule anyway.                                                                                                                         |
| Collapsing groups                                                     | It hides conditions and their issues. The depth limit already keeps filters small.                                                                                                                                          |
| Reordering                                                            | Order does not change the result ([Q4](#open-architectural-questions)).                                                                                                                                                     |
| A filter in the URL                                                   | Covered: the expression is JSON. Encode it, and check it with `validateQueryExpression` or `restore` when it comes back. A guide section shows it.                                                                          |
| Removable chips                                                       | Covered: the app renders a chip for each top-level rule of `applied`, removes that rule from a copy, and passes it to `restore` with `apply: true`, which also drops edits that were not applied. A guide section shows it. |
| Adapters for SQL, ORMs, MongoDB or OData                              | Each has its own quoting, null and case rules, which makes an adapter a security surface and a dependency to follow. The guide shows a translation, and `matchQueryExpression` checks its results on the same records.      |
| Filters from plain language                                           | Covered: the app's model returns an expression, `validateQueryExpression` checks it, a second builder with `readonly` previews it, and `restore` accepts it. Nothing needs a model in the package.                          |

### Documentation plan {#query-values-documentation}

- `examples/query-builder/people-filter.vue`: a combobox with delayed results, a
  failed request, and a restored filter whose labels arrive later.
- The saved-filter example gains a due date with periods and a labels field.
- The guide's translation section gains `during` and the three list operators,
  with the missing-value rule for `includesNone`, and sections for the URL and
  for chips.
- API tables for the new exports, and the period table above.

### Compatibility {#query-values-compatibility}

- Additive, with a minor Changeset for each part. Saved filters keep their
  meaning.
- Once a period id or its dates have shipped, changing them is breaking, like
  any other part of the [reference semantics](#reference-semantics). Adding one
  is not.
- An app that writes its own `messages.operator` or `messages.value` adds the
  new texts when it lists the operators.
- As each part ships, the non-goals for relative dates and loaded options point here.
  Fetching stays a non-goal.

### Decisions for maintainer review {#query-values-decisions}

Resolved 2026-12-25: accepted as written.

1. **QV1: new operators only when listed.** Not chosen: adding them to the
   defaults, because every server translator would have to handle them on the
   day of the upgrade.
2. **QV2: `partialOptions`, and the app loads.** Not chosen: a loader function
   on the field, because caching, errors, paging and canceling belong to the
   app.
3. **QV3: a fixed list of periods.** Not chosen: a number and a unit ("last N
   days"), which needs a new value shape and editor. It can be added later as
   its own operator.
4. **QV4: `today` comes from the app, and `during` without `resolvePeriod`
   throws.** Not chosen: the clock of the browser or server, because two people
   would see different records for the same filter without knowing why.
5. **QV5: separate operators for lists.** Not chosen: letting `isAnyOf` accept
   lists, because saved filters would start to match records they do not match
   today.

## Duplicate and move amendment {#query-item-actions-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1321](https://github.com/zprue743/ghostvue/pull/1321). Implemented in [PR #1335](https://github.com/zprue743/ghostvue/pull/1335). The slot was approved as `item-actions`. It is named
> `itemActions`, because public slot names are camelCase. It replaces the non-goal about reordering and [Q4](#open-architectural-questions),
> and it decides the matching rows of the
> [ideas left on hold](#query-values-on-hold). The other rows there stay on hold.

### What was considered {#query-item-actions-considered}

| Idea                                                       | Decision                                                                   |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| Duplicate a condition or group                             | **Add**, through a slot. See the [contract](#query-item-actions-contract). |
| Move a condition or group                                  | **Add**, through the same slot, also into another group. No drag.          |
| A shared link and removable chips                          | **An example.** The guide has the code; nothing is missing in the package. |
| Filters suggested from plain language                      | **An example.** The existing methods cover it.                             |
| Turn a condition off, collapse a group                     | [Left out](#query-item-actions-left-out).                                  |
| Adapters for SQL, Prisma, Drizzle, MongoDB, OData and RSQL | [Left out](#query-adapters-left-out).                                      |

### Problem

A user who needs a second condition like the first one enters all of it again. A
user who sees that a condition belongs in a group has to remove it and enter it
again there. An app cannot help: the builder has no place for a button on a
condition, and `restore` checks a whole filter and drops unapplied editor text.

### Contract {#query-item-actions-contract}

One new slot on `GhostQueryBuilder`, `itemActions`. The builder renders it for
every condition and nested group, before its Remove button, inside an element with
`data-part="item-actions"`. Without the slot nothing is rendered and nothing
changes. The app brings its own buttons or `GhostDropdownMenu`, so the builder
loads no menu.

```ts
interface GhostQueryItemActionsSlotProps {
  kind: 'rule' | 'group'
  id: string
  /** From the existing messages, such as `Condition 2` or `Group 2`. */
  name: string
  /** Such as `Priority is High`, or `Any condition (OR)` for a group. */
  summary: string
  disabled: boolean
  duplicate(): void
  canMoveUp: boolean
  canMoveDown: boolean
  /** One place up (`-1`) or down (`1`) in its group. */
  move(by: -1 | 1): void
  /** Groups the item can move to, in document order, without its own. The name
   * is the visible heading, such as `Group 2: Any condition (OR)`. */
  groups: readonly { id: string; name: string }[]
  /** To the end of that group. */
  moveTo(groupId: string): void
}
```

`useGhostQueryBuilder` gains the two edits behind it:

```ts
/** Id of the copy, or `null` when nothing was inserted. */
duplicateNode(nodeId: string): string | null
/** `index` counts without the moved node. Default: the end. */
moveNode(nodeId: string, groupId: string, index?: number): boolean
```

- **Draft only.** Both change the draft and make it `dirty`. The applied filter and
  the results stay until Apply. Order inside a group never changes the results.
  Another group can, so that move is an edit like any other.
- **Duplicate** inserts a copy right after the original. It copies the whole group
  with fresh ids from `createId`, incomplete and stored values included. Editor text
  that is not committed yet is not copied. Issues shown on the original show on the
  copy.
- **Move** keeps the item's ids and values. Moving to another group rebuilds its
  editors, so uncommitted editor text is dropped and the last committed value shows.
- **Refused moves.** A group cannot move into itself or a group inside it. No move
  may nest deeper than `maxDepth`, unless it leaves the item no deeper than it was.
  `groups` does not offer such a target, and `moveNode` returns `false` and changes
  nothing.
- **An emptied group** stays and reports `group-empty` on Apply. Its NOT turns off,
  as after removing the last child.
- **The root group** has no item actions. `duplicateNode` and `moveNode` on it, or on
  an unknown id, do nothing and warn in development, as `removeNode` does.
- **Disabled and read-only.** Edits do nothing. The slot gets `disabled: true`, and
  it is not rendered while `readonly`.
- **Saved filters** keep their format and `version`.

### Keyboard, focus and announcements {#query-item-actions-accessibility}

The builder handles no key. The app's controls are ordinary Tab stops before Remove,
and the same buttons serve keyboard, touch and mouse.

- After **duplicate**, focus goes to the first Field control of the copy, as after Add.
- After a **move**, the button that was used keeps focus, so several moves in a row
  need no search. When it is gone or disabled, or was an entry of a menu that closed,
  focus goes to the first focusable element in the moved item's `item-actions`, and
  without one to the item's Remove button.
- Both hold with a `GhostDropdownMenu`, which returns focus to its own button when it
  closes: the builder's target wins.
- The status region announces each result once. Three messages are new:
  `announceDuplicated(kind)` ("Condition duplicated."),
  `announceMoved(kind, position, groupName)` ("Condition moved to position 3 in
  Group 2: Any condition (OR).", with the numbers after the move) and `rootName` ("Top level"), the root's name in
  `groups` and announcements.
- The app names its controls. The guide builds the label of the menu button from `name`
  and `summary`, such as "Actions for Condition 2: Priority is High".

### Left out {#query-item-actions-left-out}

- **Dragging.** The menu does the same with every input. A drag needs drop targets
  between nested groups, scrolling and a cancel rule, and would still need the menu
  for the keyboard. It can be added over `moveNode` later.
- **Turning a condition off.** If the mark is part of the applied filter, a server
  that does not know it runs the condition anyway and returns wrong records. If it
  stays in the draft, a saved filter loses the condition without a word. Neither is
  safe by default. It needs a new expression version, and a request from an app that
  is ready to handle it.
- **Collapsing groups.** It hides conditions and their issues. `maxDepth` keeps
  filters short, and `readonly` already gives a compact view.

#### Adapters {#query-adapters-left-out}

No adapter for SQL, Prisma, Drizzle, MongoDB, OData or RSQL, in this package or in one
of its own.

- **They are security code.** Quoting, column maps and escaping decide what a filter
  may read. Each database version and ORM release can change that, and the app's
  server has to own it.
- **They differ exactly where it matters:** missing values under NOT, case, patterns
  and dates. An adapter that is nearly right returns wrong records without an error.
- **A translation is short,** because the expression is a small typed tree. The guide
  has a [worked SQL example](/components/query-builder#server-translation), and
  `matchQueryExpression` checks its results on the same records.

Reading a query language back into the builder is left out for the same reasons. An app
stores the expression, not its translation. Look again when an app shares a
translation that it runs in production.

### Two examples {#query-item-actions-examples}

- **`query-builder/shared-filter`**: applying writes the filter to the address, and a
  chip in a `GhostTagGroup` for each top-level condition can be removed by keyboard. A
  damaged link leaves the current filter alone and says so. It uses choices that load
  later and a relative date, so the round trip covers both.
- **`query-builder/suggested-filter`**: a stand-in for the app's own model returns a
  filter for a sentence. `validateQueryExpression` checks it, a read-only builder
  previews it, and "Use this filter" passes it to `restore`. An unknown field is
  explained and nothing changes. A late answer to an older sentence is ignored.

The themed saved-filter example gains the `itemActions` menu.

### Size {#query-item-actions-size}

Estimated at 0.6 kB gzip for `GhostQueryBuilder` (59.5 kB today, limit 59.9 kB), so the
limit has to be raised to about 60.6 kB. Measured in the build: 60.54 kB, limit 60.6 kB. Every app with the builder pays it, because
the edits are part of the component. The recipe stylesheet needs a place for the new
part, about 0.05 kB. The examples add nothing to a package.

### Invariants and evidence {#query-item-actions-evidence}

| Must hold                                                           | Broken if                                                                 | Evidence                                                                                   |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A copy shares nothing with its original                             | Editing the copy of a nested group changes the original, or an id repeats | Unit test: nested group, stored and incomplete values, a `createId` that repeats           |
| A move inside a group never changes the results                     | `matchQueryExpression` differs before and after                           | Unit test over generated filters and records                                               |
| A move to another group is the filter the user sees                 | A condition is lost, doubled or keeps its old place                       | Unit test: every item to every offered group, count and order of all nodes                 |
| No refused target is offered, and none is accepted                  | A group moves into its own child, or past `maxDepth`                      | Unit test, also for a restored filter that is already too deep                             |
| The applied filter waits for Apply                                  | `applied` or `revision` changes, or `apply` is emitted                    | Vue test                                                                                   |
| Focus stays with the item                                           | Focus falls to the page after a menu closes, or after a second move       | Browser (`@cross-browser`): menu and plain buttons, in and between groups, `toBeFocused()` |
| Each action is announced once                                       | Silence, or the whole filter is read                                      | Browser test of the status region; axe with the menu open and closed                       |
| Without the slot nothing changes                                    | A new element, Tab stop or text                                           | Existing tests and screenshots, unchanged                                                  |
| A link round trip keeps the meaning, and a bad link changes nothing | A wrong filter is applied from a cut-off link                             | Browser test of `shared-filter`, with results compared before and after                    |
| A suggestion never replaces the filter by itself                    | A late or invalid answer changes the draft                                | Browser test of `suggested-filter` with answers out of order                               |

### Compatibility {#query-item-actions-compatibility}

Minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. New: one slot, two
methods, three messages, one `data-part` and one exported type. An app that translates
all messages adds three. The build updates the non-goals, the slots, the composable,
the messages and the styling hooks above.

## A lighter builder (approved) {#lighter-builder-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457). Implemented in
> [PR #PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

"Field", "Operator" and "Value" stand above every condition. At 375px a condition is 266px tall, and six
of them fill three screens. This changes the opt-in recipe `query-builder.css`. Roles, names, keys, messages and markup stay.

- **Wide.** While Field, Operator and Value share one row, only the first condition of a group, and the first one after a nested
  group, shows the three labels. They work as column heads. The others keep their `label` parts in the page, visually hidden, and are still named by them.
- **A condition with an issue always shows its labels.** So does an editor with two fields, "From" and "To", and every condition whose
  parts wrap. That keeps the reason for which visible labels were chosen in
  [PR #783](https://github.com/zprue743/ghostvue/pull/783), while the labels no longer repeat on every row.
- **Narrow.** Field and Operator share a row, Value and Remove the next. Labels are visible. An editor that needs more
  room takes its own row.
- **Remove** is a ghost button instead of an outline one, on conditions and groups. Its text and its name stay.
- The gap above and below AND and OR is the same.
- An app that wants labels on each row shows them with one rule on
  `[data-part='label']`. The guide has it.

| Must hold                                                                                          | Would break it                                     | Evidence                                            |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Every control has the same name as today, wide and narrow                                          | `display: none` on a label that names a control    | Accessibility tree of the example, before and after |
| At 375px with a coarse pointer a condition with one value is at most 160px tall, with 44px targets | A third row for Remove                             | Browser test of the boxes                           |
| A condition that gets an issue shows its labels, and the others stay in line                       | "Choose a value" beside three fields without names | Browser test, screenshot                            |
| Columns line up under their labels in a group                                                      | A date editor pushes Remove to another place       | Screenshot with date, number and choice values      |
| Removing the first condition gives its labels to the next one                                      | A group without any label                          | Browser test                                        |
| A builder in a box that shrinks to its content does not collapse                                   | A container query without a width                  | Browser test, as today                              |
| Nested groups can be told apart in forced colors                                                   | Only the fill differs                              | Existing screenshot                                 |

**Compatibility.** Minor for `@ghostvue/themes`. Only apps that import the recipe see a change.

**Alternative:** keep the labels on every row, and only tighten the phone layout and Remove.
