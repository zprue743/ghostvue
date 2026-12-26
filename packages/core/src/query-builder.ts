/*
 * Types of the query expression model
 * (docs/components/query-builder-spec.md §Field schema, §Expression, §Draft,
 * §Validation). They follow the approved spec verbatim.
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
