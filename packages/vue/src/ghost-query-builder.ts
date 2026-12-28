import type { Component, MaybeRefOrGetter, Ref } from 'vue'

import type {
  GhostQueryDeepReadonly,
  GhostQueryDraft,
  GhostQueryDraftNode,
  GhostQueryDraftRule,
  GhostQueryDraftValue,
  GhostQueryDraftValueFor,
  GhostQueryDraftValueReadFor,
  GhostQueryExpression,
  GhostQueryField,
  GhostQueryFieldById,
  GhostQueryFieldType,
  GhostQueryFields,
  GhostQueryIssue,
  GhostQueryMalformedReason,
} from '@ghostvue/core/query'

/*
 * Types of the query builder's composable and component
 * (docs/components/query-builder-spec.md §Composable, §Props and
 * configuration). The expression model lives in `@ghostvue/core/query`, so a
 * server reads the same types without Vue; they are exported from here too.
 */

export type {
  GhostQueryBooleanOperator,
  GhostQueryChoiceOperator,
  GhostQueryChoiceOption,
  GhostQueryDateOperator,
  GhostQueryDeepReadonly,
  GhostQueryDraft,
  GhostQueryDraftGroup,
  GhostQueryDraftNode,
  GhostQueryDraftRule,
  GhostQueryDraftValue,
  GhostQueryDraftValueFor,
  GhostQueryDraftValueForField,
  GhostQueryDraftValueReadFor,
  GhostQueryExpression,
  GhostQueryField,
  GhostQueryFieldBase,
  GhostQueryFieldById,
  GhostQueryFieldType,
  GhostQueryFields,
  GhostQueryGroup,
  GhostQueryIssue,
  GhostQueryIssueCode,
  GhostQueryMalformedReason,
  GhostQueryMatchOptions,
  GhostQueryNumberOperator,
  GhostQueryOperatorList,
  GhostQueryOperatorOf,
  GhostQueryOperatorsByType,
  GhostQueryOptionValueOf,
  GhostQueryPartialDateRange,
  GhostQueryPartialNumberRange,
  GhostQueryPeriod,
  GhostQueryPeriodOperator,
  GhostQueryPositiveTextOperator,
  GhostQueryPresenceOperator,
  GhostQueryRule,
  GhostQueryRuleForField,
  GhostQueryRuleForOperator,
  GhostQueryStoredValue,
  GhostQueryTagOperator,
  GhostQueryTextOperator,
  GhostQueryValidationResult,
  GhostQueryValue,
  GhostQueryValueOf,
  GhostQueryValuelessOperator,
} from '@ghostvue/core/query'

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
  /**
   * Inserts a copy of a rule or nested group right after it, with new ids for
   * everything in it. Incomplete and stored values are copied, uncommitted
   * editor text is not. Id of the copy, or `null` when nothing was inserted.
   */
  duplicateNode(nodeId: string): string | null
  /**
   * Moves a rule or nested group, with its ids and values, into a group.
   * `index` is its place among the group's other items; the end by default.
   * Returns `false`, and changes nothing, when the item is there already, when
   * the group is the item or inside it, or when the item would nest deeper than
   * `maxDepth` and deeper than before.
   */
  moveNode(nodeId: string, groupId: string, index?: number): boolean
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
  /** Announcement after a copy was added. Default `Condition duplicated.` or `Group duplicated.` */
  announceDuplicated(kind: 'rule' | 'group'): string
  /**
   * Announcement after a move, from the item's new 1-based position and the
   * heading of its group. Default `Condition moved to position {position} in
   * {groupName}.`, or `Group moved …` for a group.
   */
  announceMoved(
    kind: 'rule' | 'group',
    position: number,
    groupName: string,
  ): string
  /** Name of the root group in `item-actions` move targets and announcements. Default `Top level`. */
  rootName: string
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

/** Bindings of the `item-actions` slot, for one condition or nested group. */
export interface GhostQueryItemActionsSlotProps {
  /** `rule` for a condition. */
  kind: 'rule' | 'group'
  /** Draft id of the item. */
  id: string
  /** From the existing messages, such as `Condition 2` or `Group 2`. */
  name: string
  /**
   * Such as `Priority is High`, or `Any condition (OR)` for a group. Empty
   * while a condition has no field.
   */
  summary: string
  /** The builder is disabled: every function here does nothing. */
  disabled: boolean
  /** Inserts a copy right after the item and focuses its first Field control. */
  duplicate(): void
  /** `false` for the first item of its group. */
  canMoveUp: boolean
  /** `false` for the last item of its group. */
  canMoveDown: boolean
  /** One place up (`-1`) or down (`1`) in its group. */
  move(by: -1 | 1): void
  /**
   * Groups the item can move to, in document order, without its own. The name
   * is the visible heading, such as `Group 2: Any condition (OR)`.
   */
  groups: readonly { id: string; name: string }[]
  /** Moves the item to the end of that group. */
  moveTo(groupId: string): void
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
  /**
   * Renders for every condition and nested group, before its Remove button:
   * the app's own duplicate and move controls. Not rendered while read-only.
   * Bindings: `GhostQueryItemActionsSlotProps`.
   */
  'item-actions'?(props: GhostQueryItemActionsSlotProps): unknown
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
