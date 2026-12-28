import {
  inject,
  shallowRef,
  watch,
  type ComputedRef,
  type FunctionalComponent,
  type InjectionKey,
  type Ref,
  type Slot,
} from 'vue'

import type {
  GhostQueryBuilderMessages,
  GhostQueryDeepReadonly,
  GhostQueryDraftGroup,
  GhostQueryDraftRule,
  GhostQueryDraftValue,
  GhostQueryField,
  GhostQueryFieldType,
  GhostQueryIssue,
  GhostQueryValueControlProps,
} from './ghost-query-builder'
import { parseIsoDate } from './date-picker-value'
import {
  describeQueryValue,
  isQueryListOperator,
  isQueryPeriod,
  QUERY_PERIODS,
  queryDataEqual,
  queryOperatorText,
  type QuerySchema,
} from '@ghostvue/core/query'

/*
 * Internal wiring between GhostQueryBuilder and its private group, rule and
 * editor components (docs/components/query-builder-spec.md §Parts and
 * exports: groups and rules are not public components in the first slice).
 * Nothing here is exported from the package entry.
 */

type FrozenRule = GhostQueryDeepReadonly<GhostQueryDraftRule>

/** Plural-aware "N conditions need attention." used by two announcements. */
function needAttention(count: number): string {
  return count === 1
    ? '1 condition needs attention.'
    : `${String(count)} conditions need attention.`
}

/*
 * Not `toLocaleLowerCase`: a Turkish or Lithuanian browser would render text
 * that differs from the server's and fail hydration.
 */
function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

function rangeText(
  start: string | number | null,
  end: string | number | null,
): string {
  const side = (value: string | number | null): string =>
    value === null ? '…' : String(value)
  return `${side(start)} to ${side(end)}`
}

function itemKind(kind: 'rule' | 'group'): string {
  return kind === 'rule' ? 'Condition' : 'Group'
}

/** English defaults for every component-owned string (spec §Messages). */
export const defaultQueryBuilderMessages: GhostQueryBuilderMessages = {
  groupName: (path) => `Group ${path}`,
  groupHeading: (name, combinatorText, not) =>
    not
      ? `${name}: NOT ${lowerFirst(combinatorText)}`
      : `${name}: ${combinatorText}`,
  combinatorLabel: 'Match',
  combinatorAnd: 'All conditions (AND)',
  combinatorOr: 'Any condition (OR)',
  connector: (combinator) => (combinator === 'and' ? 'AND' : 'OR'),
  notLabel: 'NOT: exclude records that match this group',
  ruleName: (index) => `Condition ${String(index)}`,
  fieldLabel: 'Field',
  operatorLabel: 'Operator',
  valueLabel: 'Value',
  rangeStart: 'From',
  rangeEnd: 'To',
  addRule: 'Add condition',
  addGroup: 'Add group',
  removeRule: (index, summary) =>
    summary
      ? `Remove condition ${String(index)}: ${summary}`
      : `Remove condition ${String(index)}`,
  removeRuleLabel: 'Remove',
  removeGroup: (path) => `Remove group ${path}`,
  operator: (operator) => queryOperatorText(operator),
  value: (value, field) => {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'
    if (typeof value === 'string') {
      if (field?.type === 'choice') {
        return (
          field.options.find((option) => option.value === value)?.label ?? value
        )
      }
      if (field?.type === 'date' && isQueryPeriod(value))
        return QUERY_PERIODS[value]
      return value
    }
    if (typeof value === 'number') return String(value)
    // A restored value of the wrong shape prints as stored.
    if ('kind' in value) return describeQueryValue(value.raw)
    if ('start' in value) return rangeText(value.start, value.end)
    if ('min' in value) return rangeText(value.min, value.max)
    const items: readonly string[] = value
    return items
      .map((item) =>
        field?.type === 'choice'
          ? (field.options.find((option) => option.value === item)?.label ??
            item)
          : item,
      )
      .join(', ')
  },
  issue: (issue) => issue.message,
  announceApplied: 'Filter applied.',
  announceBlocked: (count) => `Filter not applied. ${needAttention(count)}`,
  announceRestored: (count) => `Saved filter opened. ${needAttention(count)}`,
  announceAdded: 'Condition added.',
  announceRemoved: (index, kind, path) =>
    kind === 'rule'
      ? `Condition ${String(index)} removed.`
      : `Group ${path} removed.`,
  announceDuplicated: (kind) => `${itemKind(kind)} duplicated.`,
  announceMoved: (kind, position, groupName) =>
    `${itemKind(kind)} moved to position ${String(position)} in ${groupName}.`,
  rootName: 'Top level',
  emptyRoot: 'No conditions. All issues match.',
}

/*
 * Node ids come from saved expressions, so they can hold any character. DOM
 * ids are derived with an injective encoding (every character outside
 * [A-Za-z0-9-] becomes `_` plus its code point in hex and `_`), so two nodes
 * never share a DOM id and the server and client derive the same ids without
 * any render-order state.
 */
export function queryDomKey(nodeId: string): string {
  let key = ''
  for (const char of nodeId) {
    key += /[A-Za-z0-9-]/.test(char)
      ? char
      : `_${(char.codePointAt(0) ?? 0).toString(16)}_`
  }
  return key
}

/** Dotted 1-based position of a child: `2` in the root, `2.1` in group `2`. */
export function queryChildPath(path: string, index: number): string {
  return path === '' ? String(index + 1) : `${path}.${String(index + 1)}`
}

/** DOM ids of one node's parts. */
export interface QueryNodeDomIds {
  /** The `<li>` (or root element) that contains the node. */
  item: string
  name: string
  field: string
  fieldLabel: string
  fieldIssue: string
  operator: string
  operatorLabel: string
  operatorIssue: string
  value: string
  valueLabel: string
  valueIssue: string
  /** Text of a retained value the built-in editor cannot show. */
  valueStored: string
  /** The "To" control of a range editor; the "From" control uses `value`. */
  valueEnd: string
  valueStartLabel: string
  valueEndLabel: string
  /** Wrapper of the `item-actions` slot. */
  actions: string
  remove: string
  addRule: string
  addGroup: string
  groupIssue: string
  combinatorLabel: string
}

export function queryNodeDomIds(base: string, nodeId: string): QueryNodeDomIds {
  const prefix = `${base}-${queryDomKey(nodeId)}`
  return {
    item: `${prefix}-item`,
    name: `${prefix}-name`,
    field: `${prefix}-field`,
    fieldLabel: `${prefix}-field-label`,
    fieldIssue: `${prefix}-field-issue`,
    operator: `${prefix}-operator`,
    operatorLabel: `${prefix}-operator-label`,
    operatorIssue: `${prefix}-operator-issue`,
    value: `${prefix}-value`,
    valueLabel: `${prefix}-value-label`,
    valueIssue: `${prefix}-value-issue`,
    valueStored: `${prefix}-value-stored`,
    valueEnd: `${prefix}-value-end`,
    valueStartLabel: `${prefix}-value-start-label`,
    valueEndLabel: `${prefix}-value-end-label`,
    actions: `${prefix}-actions`,
    remove: `${prefix}-remove`,
    addRule: `${prefix}-add-rule`,
    addGroup: `${prefix}-add-group`,
    groupIssue: `${prefix}-group-issue`,
    combinatorLabel: `${prefix}-combinator-label`,
  }
}

/** Shown issues of one node, by the control they attach to. */
export interface QueryNodeIssues {
  field?: GhostQueryIssue
  operator?: GhostQueryIssue
  value?: GhostQueryIssue
  group?: GhostQueryIssue
}

/** What a condition or group tells the `item-actions` outlet about itself. */
export interface QueryItemActionsProps {
  node: FrozenRule | GhostQueryDeepReadonly<GhostQueryDraftGroup>
  /** `Condition 2` or `Group 2`. */
  name: string
  summary: string
}

/** State and actions the private parts read from the builder. */
export interface QueryBuilderContext {
  /** Base for every DOM id, from `useGhostId`. */
  baseId: ComputedRef<string>
  schema: ComputedRef<QuerySchema>
  /** The consumer's field objects by id, first entry wins. */
  fieldsById: ComputedRef<ReadonlyMap<string, GhostQueryField>>
  /** Fields offered for new rules and field changes, in schema order. */
  offeredFields: ComputedRef<readonly GhostQueryField[]>
  shownIssuesByNode: ComputedRef<ReadonlyMap<string, QueryNodeIssues>>
  disabled: ComputedRef<boolean>
  /** `readonly` and not `disabled`: static text, no controls. */
  readonly: ComputedRef<boolean>
  maxDepth: ComputedRef<number>
  /** Increases on restore, reset and clear so value editors remount. */
  generation: Ref<number>
  message<K extends keyof GhostQueryBuilderMessages>(
    key: K,
  ): GhostQueryBuilderMessages[K]
  issueText(issue: GhostQueryIssue): string
  /** "Priority is High": field label, operator text and value text. */
  ruleSummary(rule: FrozenRule): string
  operatorText(operator: string, type: GhostQueryFieldType | undefined): string
  valueText(
    value: GhostQueryDeepReadonly<GhostQueryDraftValue>,
    field: GhostQueryField | undefined,
  ): string
  valueSlot: () => Slot | undefined
  emptySlot: () => Slot | undefined
  /** Heading of every nested group and the root's name, by group id. */
  groupNames: ComputedRef<ReadonlyMap<string, string>>
  /** Outlet of the `item-actions` slot, or `undefined` without that slot. */
  itemActions: () => FunctionalComponent<QueryItemActionsProps> | undefined
  addRule(groupId: string): void
  addGroup(groupId: string): void
  removeNode(nodeId: string): void
  setCombinator(groupId: string, combinator: 'and' | 'or'): void
  setNot(groupId: string, not: boolean): void
  setField(ruleId: string, fieldId: string): void
  setOperator(ruleId: string, operator: string): void
  setValue(ruleId: string, value: GhostQueryDraftValue | undefined): void
  setPending(ruleId: string, message: string | null): void
  /** Which control holds the rule's pending text, for focus on a failed Apply. */
  setPendingControl(ruleId: string, controlId: string | null): void
}

export const queryBuilderContextKey: InjectionKey<QueryBuilderContext> =
  Symbol('GhostQueryBuilder')

/** What the built-in value editor needs from the rule that renders it. */
export interface QueryBuilderRuleEditorContext {
  rule: ComputedRef<FrozenRule>
  field: ComputedRef<GhostQueryField | undefined>
  controlProps: ComputedRef<GhostQueryValueControlProps>
  /** DOM ids of the rule, for the From/To labels and "To" control of ranges. */
  ids: ComputedRef<QueryNodeDomIds>
}

export const queryBuilderRuleEditorKey: InjectionKey<QueryBuilderRuleEditorContext> =
  Symbol('GhostQueryBuilderRuleEditor')

/**
 * Builder and rule context for a built-in value editor. The editors take no
 * props, so `<component :is="slot.DefaultEditor" />` works unchanged inside
 * the `value` slot.
 */
export function useQueryRuleEditor(): {
  ctx: QueryBuilderContext
  editor: QueryBuilderRuleEditorContext
} {
  const ctx = inject(queryBuilderContextKey, null)
  const editor = inject(queryBuilderRuleEditorKey, null)
  if (!ctx || !editor) {
    throw new Error(
      'The query builder DefaultEditor must be rendered by GhostQueryBuilder',
    )
  }
  return { ctx, editor }
}

/**
 * Seed for a primitive used uncontrolled. GhostSelect (single) and
 * GhostRadioGroup treat an `undefined` model as uncontrolled and warn
 * (GHOST001) when a value they did not emit defines it later, but an empty
 * yes/no or choice rule has no value yet. Their editors therefore pass the draft value as
 * `defaultValue` and remount (through `key`) only when the draft changes
 * to something the editor did not propose itself, such as normalization.
 */
export function useQueryEditorSeed<T>(read: () => T): {
  seed: Readonly<Ref<T>>
  key: Readonly<Ref<number>>
  propose(next: T): void
} {
  const seed = shallowRef(read())
  const key = shallowRef(0)
  watch(read, (next) => {
    if (queryDataEqual(next, seed.value)) return
    seed.value = next
    key.value += 1
  })
  return {
    seed,
    key,
    propose(next) {
      seed.value = next
    },
  }
}

function isIsoDateOrNull(value: unknown): boolean {
  return value === null || (typeof value === 'string' && !!parseIsoDate(value))
}

function isNumberOrNull(value: unknown): boolean {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

/**
 * Whether the built-in editor for `type` and `operator` can show `value` in
 * its control. A restored value of the wrong shape (an unparseable date, a
 * string on a number field, a stored value) or one kept across an operator
 * change cannot be shown there, so the editor prints it as text instead and
 * the user can see what they are repairing (spec §Draft: the value is kept
 * for display).
 */
export function queryEditorShowsValue(
  value: GhostQueryDeepReadonly<GhostQueryDraftValue>,
  type: GhostQueryFieldType,
  operator: string | null,
): boolean {
  if (typeof value === 'object' && !Array.isArray(value) && 'kind' in value)
    return false
  const range = operator === 'between'
  switch (type) {
    case 'text':
      return typeof value === 'string'
    case 'boolean':
      return typeof value === 'boolean'
    case 'choice':
      return isQueryListOperator(operator)
        ? Array.isArray(value) &&
            value.every((item: unknown) => typeof item === 'string')
        : typeof value === 'string'
    case 'number':
      return range
        ? typeof value === 'object' &&
            'min' in value &&
            isNumberOrNull(value.min) &&
            isNumberOrNull(value.max)
        : typeof value === 'number' && Number.isFinite(value)
    case 'date':
      if (operator === 'during') return isQueryPeriod(value)
      return range
        ? typeof value === 'object' &&
            'start' in value &&
            isIsoDateOrNull(value.start) &&
            isIsoDateOrNull(value.end)
        : typeof value === 'string' && isIsoDateOrNull(value)
  }
}
