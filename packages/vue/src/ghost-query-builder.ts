import type { Component, MaybeRefOrGetter, Ref } from 'vue'

/*
 * Types for the query builder expression model
 * (docs/components/query-builder-spec.md §Field schema, §Expression, §Draft,
 * §Validation, §Composable). They follow the approved spec verbatim so later
 * slices (the `GhostQueryBuilder` component, value editors) build on the same
 * names.
 *
 * The serialized expression is a durable contract: apps persist it. Renaming
 * an operator, changing a value shape or changing the reference semantics is
 * a breaking change (spec §Compatibility and release impact).
 */

/** Value type of a field. Fixes its operators and value shapes. */
export type GhostQueryFieldType =
  'choice' | 'boolean' | 'date' | 'text' | 'number'

/** Properties every field type shares. */
export interface GhostQueryFieldBase<Id extends string = string> {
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
  /**
   * Synchronous business validation of a complete value. Return a message to
   * block Apply with `value-rejected`, or `null` to accept. Must be pure.
   */
  validate?: (value: unknown, operator: string) => string | null
}

/** One choice of a `choice` field. */
export interface GhostQueryChoiceOption<Value extends string = string> {
  /** Non-empty and unique within the field. */
  value: Value
  label: string
  /** Kept for saved filters. Not offered for new values. Blocks Apply. */
  retired?: boolean
}

/** Operators every field type supports. They test for an absent or `null` record value. */
export type GhostQueryPresenceOperator = 'isMissing' | 'isPresent'
export type GhostQueryChoiceOperator =
  'is' | 'isNot' | 'isAnyOf' | 'isNoneOf' | GhostQueryPresenceOperator
/**
 * Choice operators for a record value that is a list, such as an issue's
 * labels. A field has them only when its `operators` list names them.
 */
export type GhostQueryTagOperator =
  'includesAny' | 'includesAll' | 'includesNone'
export type GhostQueryBooleanOperator = 'is' | GhostQueryPresenceOperator
export type GhostQueryDateOperator =
  'on' | 'before' | 'after' | 'between' | GhostQueryPresenceOperator
/** Date operator that a field has only when its `operators` list names it. */
export type GhostQueryPeriodOperator = 'during'

/**
 * A relative date, stored by name in a `during` rule. `resolveQueryPeriod`
 * gives its dates for a given day.
 */
export type GhostQueryPeriod =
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

export type GhostQueryTextOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'isEmpty'
  | 'isNotEmpty'
  | GhostQueryPresenceOperator
export type GhostQueryNumberOperator =
  | 'equals'
  | 'notEquals'
  | 'lessThan'
  | 'lessThanOrEqual'
  | 'greaterThan'
  | 'greaterThanOrEqual'
  | 'between'
  | GhostQueryPresenceOperator

/** Operators that never take a value, whatever the field's options. */
export type GhostQueryValuelessOperator =
  GhostQueryPresenceOperator | 'isEmpty' | 'isNotEmpty'

/** Non-empty subset and order of a type's operators. The first is the default. */
export type GhostQueryOperatorList<Operator extends string> = readonly [
  Operator,
  ...Operator[],
]

/**
 * Consumer-owned field definition. The builder reads it and never mutates
 * it. An omitted `operators` list means every default operator of the type, in
 * the order of the spec's operator table. `during`, `includesAny`,
 * `includesAll` and `includesNone` are never defaults.
 */
export type GhostQueryField =
  | (GhostQueryFieldBase & {
      type: 'choice'
      options: readonly GhostQueryChoiceOption[]
      /**
       * `options` holds only the choices known so far, and may be empty. Any
       * non-empty string is then a valid value, shown as stored until the app
       * adds its option.
       * @default false
       */
      partialOptions?: boolean
      operators?: GhostQueryOperatorList<
        GhostQueryChoiceOperator | GhostQueryTagOperator
      >
    })
  | (GhostQueryFieldBase & {
      type: 'boolean'
      operators?: GhostQueryOperatorList<GhostQueryBooleanOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'date'
      /** Earliest allowed date, `'YYYY-MM-DD'`. Does not limit periods. */
      min?: string
      /** Latest allowed date, `'YYYY-MM-DD'`. Does not limit periods. */
      max?: string
      /**
       * Periods that `during` offers, in order. A saved period that is left
       * out stays valid.
       * @default every period, in the order of `GhostQueryPeriod`
       */
      periods?: readonly [GhostQueryPeriod, ...GhostQueryPeriod[]]
      operators?: GhostQueryOperatorList<
        GhostQueryDateOperator | GhostQueryPeriodOperator
      >
    })
  | (GhostQueryFieldBase & {
      type: 'text'
      operators?: GhostQueryOperatorList<GhostQueryTextOperator>
    })
  | (GhostQueryFieldBase & {
      type: 'number'
      min?: number
      max?: number
      /** Finite and greater than `0` when given. */
      step?: number
      operators?: GhostQueryOperatorList<GhostQueryNumberOperator>
    })

/** A field schema. Field ids must be unique, non-empty strings. */
export type GhostQueryFields = readonly GhostQueryField[]

/** Serialized, validated filter. JSON-native, so it round-trips through `JSON.stringify`. */
export interface GhostQueryExpression<
  Fields extends GhostQueryFields = GhostQueryFields,
> {
  version: 1
  root: GhostQueryGroup<Fields>
}

/** AND/OR group of rules and nested groups. */
export interface GhostQueryGroup<
  Fields extends GhostQueryFields = GhostQueryFields,
> {
  kind: 'group'
  /** Stable node id, unique within the expression. */
  id: string
  combinator: 'and' | 'or'
  /** NOT on the whole group: matches records the group does not match. */
  not: boolean
  children: readonly (GhostQueryRule<Fields> | GhostQueryGroup<Fields>)[]
}

/**
 * One member per usable field, operator and value shape. Retired and
 * option-less choice fields are excluded.
 */
export type GhostQueryRule<Fields extends GhostQueryFields = GhostQueryFields> =
  GhostQueryRuleForField<Fields[number]>

/*
 * The conditional types below distribute over the field union and then over
 * each field's operator union, so checking `rule.field` narrows `operator`,
 * and checking `operator` narrows `value`. Whether a member has `value`
 * depends only on the operator, never on the inferred value type.
 */

/** Rule members for one field. */
export type GhostQueryRuleForField<F> = F extends GhostQueryField
  ? F extends { retired: true }
    ? never
    : F extends { type: 'choice' } // a choice field with no options is unusable
      ? [GhostQueryOptionValueOf<F>] extends [never]
        ? never
        : GhostQueryRuleForOperator<F, GhostQueryOperatorOf<F>>
      : GhostQueryRuleForOperator<F, GhostQueryOperatorOf<F>>
  : never

/** Rule members for one field and each of the given operators. */
export type GhostQueryRuleForOperator<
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

/** The default operators of each field type, keyed by type. */
export interface GhostQueryOperatorsByType {
  choice: GhostQueryChoiceOperator
  boolean: GhostQueryBooleanOperator
  date: GhostQueryDateOperator
  text: GhostQueryTextOperator
  number: GhostQueryNumberOperator
}

/** The field's own `operators` list when given, else the default operators of its type. */
export type GhostQueryOperatorOf<F extends GhostQueryField> = F extends {
  operators: GhostQueryOperatorList<infer Op>
}
  ? Op
  : GhostQueryOperatorsByType[F['type']]

/** Complete value for one operator; `never` for valueless operators. */
export type GhostQueryValueOf<
  F extends GhostQueryField,
  Op extends string,
> = Op extends GhostQueryValuelessOperator
  ? never
  : F extends { type: 'choice' }
    ? Op extends 'isAnyOf' | 'isNoneOf' | GhostQueryTagOperator
      ? readonly [GhostQueryOptionValueOf<F>, ...GhostQueryOptionValueOf<F>[]]
      : GhostQueryOptionValueOf<F>
    : F extends { type: 'boolean' }
      ? boolean
      : F extends { type: 'date' }
        ? Op extends 'between'
          ? { start: string; end: string }
          : Op extends GhostQueryPeriodOperator
            ? GhostQueryPeriod
            : string
        : F extends { type: 'number' }
          ? Op extends 'between'
            ? { min: number; max: number }
            : number
          : F extends { type: 'text' }
            ? string
            : never

/** The schema-wide value union, used where no field is known. */
export type GhostQueryValue =
  | string
  | number
  | boolean
  | readonly string[]
  | { start: string; end: string }
  | { min: number; max: number }

/** The draft root. Mirrors {@link GhostQueryExpression} node for node. */
export interface GhostQueryDraft {
  version: 1
  root: GhostQueryDraftGroup
}

/** Draft group. Same shape as {@link GhostQueryGroup}. */
export interface GhostQueryDraftGroup {
  kind: 'group'
  id: string
  combinator: 'and' | 'or'
  not: boolean
  /** Document order. An empty nested group is a `group-empty` issue. */
  children: readonly GhostQueryDraftNode[]
}

/** Draft rule. Wider than {@link GhostQueryRule} so half-edited and restored rules are kept for repair. */
export interface GhostQueryDraftRule {
  kind: 'rule'
  id: string
  /** `null` until the user picks a field. May name an unknown field. */
  field: string | null
  /** `null` until a field is picked. May be incompatible with the field. */
  operator: string | null
  /** Absent when no value has been entered or the operator takes none. */
  value?: GhostQueryDraftValue
}

export type GhostQueryDraftNode = GhostQueryDraftGroup | GhostQueryDraftRule

/** Any value a draft rule can hold, complete or not. */
export type GhostQueryDraftValue =
  | GhostQueryValue
  | GhostQueryPartialDateRange
  | GhostQueryPartialNumberRange
  | GhostQueryStoredValue

/** Date `between` with one or both ends still empty. */
export interface GhostQueryPartialDateRange {
  start: string | null
  end: string | null
}

/** Number `between` with one or both ends still empty. */
export interface GhostQueryPartialNumberRange {
  min: number | null
  max: number | null
}

/** A restored value that fits no shape for its field, kept verbatim for display. */
export interface GhostQueryStoredValue {
  kind: 'stored'
  raw: unknown
}

/** The field with id `Id` in `Fields`. */
export type GhostQueryFieldById<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = Extract<Fields[number], { id: Id }>

/**
 * Literal option values of a choice field, from `defineQueryFields`; `never`
 * for `options: []`. With `partialOptions` it is `string`.
 */
export type GhostQueryOptionValueOf<F> = F extends {
  type: 'choice'
  options: infer Options extends readonly GhostQueryChoiceOption[]
}
  ? F extends { partialOptions: true }
    ? string
    : Options[number]['value']
  : never

/** Values an editor may propose for one field, for any of its operators. */
export type GhostQueryDraftValueForField<F extends GhostQueryField> =
  F extends {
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

/** Values an editor may propose for the field with id `Id`. */
export type GhostQueryDraftValueFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = GhostQueryDraftValueForField<GhostQueryFieldById<Fields, Id>>

/** What a rule on this field can hold: proposals plus a restored stored value. */
export type GhostQueryDraftValueReadFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> = GhostQueryDraftValueFor<Fields, Id> | GhostQueryStoredValue

/** Recursively read-only view of a frozen draft or expression snapshot. */
export type GhostQueryDeepReadonly<T> = T extends object
  ? { readonly [K in keyof T]: GhostQueryDeepReadonly<T[K]> }
  : T

/**
 * Text operators whose comparison {@link GhostQueryMatchOptions.compareText}
 * decides. `notEquals` and `notContains` are never passed: the matcher derives
 * them as the complement of `equals` and `contains`.
 */
export type GhostQueryPositiveTextOperator =
  'equals' | 'contains' | 'startsWith'

/** Options of {@link matchQueryExpression}. */
export interface GhostQueryMatchOptions<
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
  /**
   * First and last date of a period, both included. Required to match an
   * expression with a `during` rule, usually with `resolveQueryPeriod` and
   * the same `today` for every record.
   */
  resolvePeriod?: (period: GhostQueryPeriod) => { start: string; end: string }
}

/** Why input could not be read as an expression. No draft is produced. */
export type GhostQueryMalformedReason =
  'malformed' | 'unsupported-version' | 'duplicate-id'

/** Result of {@link validateQueryExpression}. */
export type GhostQueryValidationResult<Fields extends GhostQueryFields> =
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

/** Payload of a successful Apply. */
export interface GhostQueryApplyEvent<Fields extends GhostQueryFields> {
  /** Fresh, frozen, normalized expression. */
  expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
  /** Increases by one on every successful Apply; never decreases. */
  revision: number
}

/** Result of `apply()`. A failure leaves the applied expression unchanged. */
export type GhostQueryApplyResult<Fields extends GhostQueryFields> =
  | {
      ok: true
      expression: GhostQueryDeepReadonly<GhostQueryExpression<Fields>>
      revision: number
    }
  | { ok: false; issues: readonly GhostQueryIssue[] }

/** Mirrors the validation result: `issues` is empty when status was `valid`. */
export type GhostQueryRestoreResult =
  | { ok: true; issues: readonly GhostQueryIssue[]; applied: boolean }
  | { ok: false; reason: GhostQueryMalformedReason }

/** A blocking problem attached to one control of one draft node. */
export interface GhostQueryIssue {
  /** Id of the rule or group the issue belongs to. */
  nodeId: string
  code: GhostQueryIssueCode
  /** Which control the issue is attached to. */
  target: 'field' | 'operator' | 'value' | 'group'
  /** English default text. */
  message: string
}

export type GhostQueryIssueCode =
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

/** Options for {@link useGhostQueryBuilder}. */
export interface UseGhostQueryBuilderOptions<
  Fields extends readonly GhostQueryField[],
> {
  /**
   * Consumer-owned schema. Read shallowly: replacing the array, or an entry
   * of a reactive array, revalidates the draft and `appliedIssues`. A field
   * object mutated in place is not detected.
   */
  fields: MaybeRefOrGetter<Fields>
  /**
   * Initial draft, read once at setup through `validateQueryExpression`.
   * Malformed input starts an empty draft and warns in development.
   */
  defaultExpression?: unknown
  /**
   * When the default expression has no blocking issue, it is also the
   * initial applied expression at revision `1`. `onApply` is not called.
   */
  applyDefault?: boolean
  /**
   * Mints ids for nodes the user adds. Never called during setup. A returned
   * id that is empty, `'root'` or already in the draft is a development error
   * and is replaced.
   */
  createId?: (kind: 'rule' | 'group') => string
  /** Nesting levels the user can create, counting the root as 1. Default `3`. */
  maxDepth?: MaybeRefOrGetter<number>
  /** Default `false`. Edit methods do nothing while `true`. */
  disabled?: MaybeRefOrGetter<boolean>
  /** Default `false`. Edit methods do nothing while `true`. */
  readonly?: MaybeRefOrGetter<boolean>
  /** Called after every successful Apply, including a refresh of an unchanged draft. */
  onApply?: (event: GhostQueryApplyEvent<Fields>) => void
}

/** State and actions returned by {@link useGhostQueryBuilder}. */
export interface UseGhostQueryBuilderReturn<Fields extends GhostQueryFields> {
  /** Current frozen draft. Every edit replaces it, so it can be watched by reference. */
  draft: Readonly<Ref<GhostQueryDeepReadonly<GhostQueryDraft>>>
  /** Last applied expression, or `null` before the first Apply. */
  applied: Readonly<
    Ref<GhostQueryDeepReadonly<GhostQueryExpression<Fields>> | null>
  >
  /** Revision of `applied`; `0` before the first Apply. */
  revision: Readonly<Ref<number>>
  /** `true` when the draft differs from `applied` (or from an empty root when nothing is applied). */
  dirty: Readonly<Ref<boolean>>
  /** Non-empty when a schema change made `applied` stale. */
  appliedIssues: Readonly<Ref<readonly GhostQueryIssue[]>>
  /** All current blocking issues of the draft, in document order. */
  issues: Readonly<Ref<readonly GhostQueryIssue[]>>
  /** Issues to display under the timing rule in the state model. */
  shownIssues: Readonly<Ref<readonly GhostQueryIssue[]>>
  /**
   * Validates the draft. Success replaces the applied expression, increments
   * `revision` and calls `onApply`; failure keeps them and shows every issue.
   */
  apply(): GhostQueryApplyResult<Fields>
  /**
   * Replaces the draft with a parsed expression. With `apply: true` it then
   * applies. Malformed input changes nothing.
   */
  restore(
    input: unknown,
    options?: { apply?: boolean },
  ): GhostQueryRestoreResult
  /** Replaces the draft with the applied expression, else the last restored or default input, else an empty root. */
  reset(): void
  /** Replaces the draft with an empty root group, keeping the root id. Does not apply. */
  clear(): void
  /** Appends an empty rule. New rule id, or `null` when nothing was inserted. */
  addRule(groupId: string): string | null
  /** Appends a group with one empty rule. New group id, or `null` when nothing was inserted. */
  addGroup(groupId: string): string | null
  /** Removes a rule or nested group. The root is never removed; use `clear()`. */
  removeNode(nodeId: string): void
  /** Changes how the rules of a group combine. */
  setCombinator(groupId: string, combinator: 'and' | 'or'): void
  /** Sets NOT on a group. Turning NOT on does nothing while the group is empty. */
  setNot(groupId: string, not: boolean): void
  /** Picks an offered field and carries over the operator and value when they still fit. */
  setField(ruleId: string, fieldId: string): void
  /**
   * Picks one of the rule's field operators. A valueless operator removes the
   * value, and so does a change to or from `during`.
   */
  setOperator(ruleId: string, operator: string): void
  /** Stores a frozen copy of `value`; `undefined` removes it. Never applies. */
  setValue(ruleId: string, value: GhostQueryDraftValue | undefined): void
  /** Reports uncommitted editor text. While set, Apply reports `value-pending`. */
  setPending(ruleId: string, message: string | null): void
}

// ---------------------------------------------------------------------------
// GhostQueryBuilder component (spec §Props and configuration, §Events, slots,
// and exposed methods, §Value editor customization, §Messages)
// ---------------------------------------------------------------------------

/** Context passed to {@link GhostQueryBuilderMessages.issue}. */
export interface GhostQueryIssueContext {
  /** The schema field the issue's rule uses, when the schema has one with that id. */
  field: GhostQueryField | undefined
  /** The draft rule or group the issue belongs to. */
  node: GhostQueryDeepReadonly<GhostQueryDraftNode>
}

/**
 * Every component-owned string. Overrides are read when text is produced, so
 * a locale change updates names and the next announcement. Formatters receive
 * positions and labels and handle plurals.
 */
export interface GhostQueryBuilderMessages {
  /** Name of a nested group from its dotted position, such as `2` or `2.1`. Default `Group {path}`. */
  groupName(path: string): string
  /**
   * Visible heading that names a nested group, built from its name and the
   * current combinator text. Default `Group 2: Any condition (OR)`, or
   * `Group 2: NOT any condition (OR)` while NOT is on.
   */
  groupHeading(name: string, combinatorText: string, not: boolean): string
  /** Name of the AND/OR radio group. Default `Match`. */
  combinatorLabel: string
  /** Default `All conditions (AND)`. */
  combinatorAnd: string
  /** Default `Any condition (OR)`. */
  combinatorOr: string
  /** Visible connector between the items of a group. Hidden from assistive technology. Default `AND` / `OR`. */
  connector(combinator: 'and' | 'or'): string
  /** Label of the NOT checkbox. Default `NOT: exclude records that match this group`. */
  notLabel: string
  /** Name of a condition from its 1-based position in its group. Default `Condition {index}`. */
  ruleName(index: number): string
  /** Default `Field`. */
  fieldLabel: string
  /** Default `Operator`. */
  operatorLabel: string
  /** Default `Value`. */
  valueLabel: string
  /** Label of the first input of a range editor. Default `From`. */
  rangeStart: string
  /** Label of the second input of a range editor. Default `To`. */
  rangeEnd: string
  /** Default `Add condition`. */
  addRule: string
  /** Default `Add group`. */
  addGroup: string
  /**
   * Accessible name of a condition's remove button, set as its `aria-label`.
   * Start it with the `removeRuleLabel` text so the visible label stays part
   * of the name. Default `Remove condition {index}: {summary}`.
   */
  removeRule(index: number, summary: string): string
  /**
   * Visible text of a condition's remove button. Kept short so the button
   * fits narrow layouts; `removeRule` supplies the full name. Default `Remove`.
   */
  removeRuleLabel: string
  /** Name of a group's remove button. Default `Remove group {path}`. */
  removeGroup(path: string): string
  /** Text of an operator for a field type, such as `is`, `is any of` or `is empty text`. */
  operator(operator: string, type: GhostQueryFieldType): string
  /**
   * Readable text of a stored value in summaries and read-only output, such
   * as option labels, `Yes`/`No` or `1 to 5`. For a date field it also
   * receives period ids, such as `last7Days` for `the last 7 days`.
   */
  value(
    value: GhostQueryDeepReadonly<GhostQueryDraftValue>,
    field: GhostQueryField | undefined,
  ): string
  /** Text of a blocking issue. Default: the issue's English `message`. */
  issue(issue: GhostQueryIssue, context: GhostQueryIssueContext): string
  /** Default `Filter applied.` */
  announceApplied: string
  /** Default `Filter not applied. {count} conditions need attention.` */
  announceBlocked(count: number): string
  /** Default `Saved filter opened. {count} conditions need attention.` */
  announceRestored(count: number): string
  /** Default `Condition added.` (also after Add group, which adds one condition). */
  announceAdded: string
  /**
   * Announcement after a removal, from the removed item's 1-based position in
   * its group. Default `Condition {index} removed.`, or `Group {path} removed.`
   * for a group.
   */
  announceRemoved(index: number, kind: 'rule' | 'group', path: string): string
  /** Default content of the `empty` slot. Default `No conditions. All issues match.` */
  emptyRoot: string
}

/** Props of {@link GhostQueryBuilder}. Name the root with native `aria-label` or `aria-labelledby`. */
export interface GhostQueryBuilderProps<
  Fields extends readonly GhostQueryField[],
> {
  /** Consumer-owned schema. Reactive: a change revalidates the draft and never changes the applied expression. */
  fields: Fields
  /**
   * Initial draft, read once at setup through `validateQueryExpression`.
   * Malformed input starts an empty draft and warns in development.
   */
  defaultExpression?: unknown
  /**
   * When the default expression has no blocking issue, it is also the
   * initial applied expression at revision `1`. No `apply` event is emitted.
   */
  applyDefault?: boolean
  /**
   * Mints ids for nodes the user adds. Never called during setup, so a random
   * or counter id is SSR-safe. A returned duplicate is a development error
   * and is replaced.
   */
  createId?: ((kind: 'rule' | 'group') => string) | undefined
  /** Nesting levels the user can create, counting the root as 1. */
  maxDepth?: number
  /** Disables every control. Programmatic `restore`, `reset`, `clear` and `apply` still work. */
  disabled?: boolean
  /**
   * Renders the draft as static text with no form controls and no add or
   * remove actions. `disabled` takes precedence.
   */
  readonly?: boolean
  /** Reactive overrides for every component-owned string. Omitted entries use the English defaults. */
  messages?: Partial<GhostQueryBuilderMessages> | undefined
}

/** Events of {@link GhostQueryBuilder}. */
export interface GhostQueryBuilderEmits<
  Fields extends readonly GhostQueryField[],
> {
  /**
   * After every successful Apply, including a programmatic one, a restore
   * with `apply: true` and an Apply of an unchanged draft (a refresh). The
   * expression is a fresh, frozen, deep copy. Never emitted for
   * `applyDefault`.
   */
  apply: [payload: GhostQueryApplyEvent<Fields>]
}

/** Bindings of the `actions` slot. The same members are exposed on the template ref. */
export interface GhostQueryActionsSlotProps<
  Fields extends readonly GhostQueryField[],
> {
  /** Validates the draft and applies it, or shows its issues. */
  apply(options?: { focus?: boolean }): GhostQueryApplyResult<Fields>
  /** Replaces the draft with the applied expression. */
  reset(): void
  /** Replaces the draft with an empty root group. Does not apply. */
  clear(): void
  /** Last applied expression, or `null` before the first Apply. */
  applied: GhostQueryDeepReadonly<GhostQueryExpression<Fields>> | null
  /** Revision of `applied`; `0` before the first Apply. */
  revision: number
  /** `true` when the draft differs from `applied`. */
  dirty: boolean
  /** Current blocking issues of the draft, in document order. */
  issues: readonly GhostQueryIssue[]
  /** Issues of `applied` against the current `fields`. */
  appliedIssues: readonly GhostQueryIssue[]
}

/** Bindings for a value editor's labelled control(s). */
export interface GhostQueryValueControlProps {
  id: string
  'aria-labelledby': string
  'aria-describedby'?: string
  'aria-invalid'?: 'true'
  disabled: boolean
  readonly: boolean
}

/** `value` slot bindings for the field with id `Id`. */
export interface GhostQueryValueSlotPropsFor<
  Fields extends readonly GhostQueryField[],
  Id extends string,
> {
  /** Top-level discriminant: TypeScript does not narrow on `field.id`. */
  fieldId: Id
  /** Type of the rule's field, such as `text` or `number`. */
  fieldType: GhostQueryFieldById<Fields, Id>['type']
  /** The app's field definition. */
  field: GhostQueryFieldById<Fields, Id>
  /** The draft rule. Read-only; propose changes with `setValue`. */
  rule: GhostQueryDeepReadonly<GhostQueryDraftRule>
  /** The rule's operator, which takes a value for this slot to render. */
  operator: string
  /** Current draft value, possibly incomplete, stored or absent. */
  value:
    GhostQueryDeepReadonly<GhostQueryDraftValueReadFor<Fields, Id>> | undefined
  /** Proposes a new draft value for this field only; `undefined` removes it. Never applies. */
  setValue(value: GhostQueryDraftValueFor<Fields, Id> | undefined): void
  /**
   * Reports text the editor holds but has not committed yet. While set,
   * Apply reports `value-pending` with this message on the rule.
   */
  setPending(message: string | null): void
  /** Bindings for the editor's labelled control(s). */
  controlProps: GhostQueryValueControlProps
  /** Renders the built-in editor for this rule. */
  DefaultEditor: Component
}

/** One member per field id, so checking `fieldId` (or `fieldType`) narrows every binding. */
export type GhostQueryValueSlotProps<
  Fields extends readonly GhostQueryField[] = readonly GhostQueryField[],
> = {
  [Id in Fields[number]['id']]: GhostQueryValueSlotPropsFor<Fields, Id>
}[Fields[number]['id']]

/** Slots of {@link GhostQueryBuilder}. */
export interface GhostQueryBuilderSlots<
  Fields extends readonly GhostQueryField[],
> {
  /** Renders after the root group, typically Apply, Reset and the app's Save button. Bindings: `GhostQueryActionsSlotProps<Fields>`. */
  actions?(props: GhostQueryActionsSlotProps<Fields>): unknown
  /**
   * Replaces the value editor of every rule that has a usable field and an
   * operator that takes a value. Bindings: `GhostQueryValueSlotProps<Fields>`,
   * one member per field, so checking `fieldId` narrows them.
   */
  value?(props: GhostQueryValueSlotProps<Fields>): unknown
  /** Renders inside an empty root group, before its Add condition button. */
  empty?(): unknown
}

/** Members of a {@link GhostQueryBuilder} template ref. */
export interface GhostQueryBuilderExposed<
  Fields extends readonly GhostQueryField[],
> {
  /**
   * Validates the draft. Success replaces the applied expression and emits
   * `apply`. Failure keeps it, shows every issue and, unless `focus: false`,
   * focuses the first invalid control.
   */
  apply(options?: { focus?: boolean }): GhostQueryApplyResult<Fields>
  /**
   * Replaces the draft with a parsed expression. With `apply: true` it then
   * applies without moving focus. Malformed input changes nothing.
   */
  restore(
    input: unknown,
    options?: { apply?: boolean },
  ): GhostQueryRestoreResult
  /** Replaces the draft with the applied expression, else the last restored or default input, else an empty root. */
  reset(): void
  /** Replaces the draft with an empty root group, keeping the root id. Does not apply. */
  clear(): void
  /** Current draft. Read-only; edit through the UI or `restore`. */
  readonly draft: GhostQueryDeepReadonly<GhostQueryDraft>
  /** Last applied expression, or `null` before the first Apply. */
  readonly applied: GhostQueryDeepReadonly<GhostQueryExpression<Fields>> | null
  /** Revision of `applied`; `0` before the first Apply. */
  readonly revision: number
  /** `true` when the draft differs from `applied` (or from an empty root when nothing is applied). */
  readonly dirty: boolean
  /** Current blocking issues of the draft, in document order, whether or not they are displayed yet. */
  readonly issues: readonly GhostQueryIssue[]
  /** Issues found when `applied` is revalidated against the current `fields`. */
  readonly appliedIssues: readonly GhostQueryIssue[]
}
