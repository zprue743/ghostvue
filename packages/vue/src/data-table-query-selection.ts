import { isActiveDataTableFilter } from '@ghostvue/core/table'
import { toRaw } from 'vue'

import type {
  DataTableColumnFilter,
  DataTableRowId,
  DataTableSelection,
  DataTableSelectionAnnouncementContext,
  DataTableSelectionQuery,
} from './ghost-data-table'

/*
 * Query-selection snapshot rules (spec "Stored query snapshot", QS4). The
 * snapshot holds only primitives, frozen arrays, and frozen plain objects, so
 * nothing in `selection.query` can change after the opt-in: a `Date` is stored
 * as its ISO string because `Object.freeze` does not freeze its internal time.
 * Every accepted value survives `JSON.stringify` unchanged in meaning; any
 * other value is rejected so the app never sends a partial or throwing body.
 */

/** Result of {@link snapshotSelectionQuery}. */
export type SelectionQuerySnapshot =
  | { ok: true; query: DataTableSelectionQuery }
  | {
      ok: false
      /** Column id, or `globalFilter`. */
      source: string
      /** Human-readable type of the rejected value. */
      type: string
    }

class UnsupportedFilterValue extends Error {
  constructor(readonly type: string) {
    super(type)
  }
}

function describeType(value: unknown): string {
  if (value === null) return 'null'
  if (typeof value === 'number') {
    return Number.isNaN(value) ? 'NaN' : String(value)
  }
  if (typeof value !== 'object') return typeof value
  if (value instanceof Date) return 'invalid Date'
  const name = (value as { constructor?: { name?: unknown } }).constructor?.name
  return typeof name === 'string' && name !== '' ? name : 'object'
}

function isPlainObject(value: object): boolean {
  const proto: unknown = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/**
 * Deep, frozen, JSON-safe copy of one filter value. `ancestors` holds the
 * arrays and objects on the current path, checked before recursing, so a
 * cycle is rejected instead of overflowing the stack.
 */
function snapshotValue(input: unknown, ancestors: Set<object>): unknown {
  // Unwrap Vue proxies at every level; the consumer's objects are only read.
  const value: unknown =
    typeof input === 'object' && input !== null ? toRaw(input) : input
  if (value === null) return null
  switch (typeof value) {
    case 'string':
    case 'boolean':
      return value
    case 'number':
      if (!Number.isFinite(value))
        throw new UnsupportedFilterValue(describeType(value))
      // `JSON.stringify(-0)` writes `0`; store what the request will carry.
      return Object.is(value, -0) ? 0 : value
    case 'object':
      break
    default:
      throw new UnsupportedFilterValue(describeType(value))
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new UnsupportedFilterValue('invalid Date')
    }
    return value.toISOString()
  }
  if (ancestors.has(value)) throw new UnsupportedFilterValue('cyclic value')
  if (Array.isArray(value)) {
    ancestors.add(value)
    const copy: unknown[] = []
    for (let index = 0; index < value.length; index += 1) {
      // `JSON.stringify` turns a hole into `null`, which changes the meaning.
      if (!(index in value)) throw new UnsupportedFilterValue('sparse array')
      copy.push(snapshotValue(value[index], ancestors))
    }
    ancestors.delete(value)
    return Object.freeze(copy)
  }
  if (!isPlainObject(value)) {
    throw new UnsupportedFilterValue(describeType(value))
  }
  ancestors.add(value)
  const copy: Record<string, unknown> = {}
  for (const key of Object.keys(value)) {
    // Define rather than assign: assigning an own `__proto__` key (as
    // `JSON.parse` produces) would call the inherited setter and drop it.
    Object.defineProperty(copy, key, {
      value: snapshotValue((value as Record<string, unknown>)[key], ancestors),
      enumerable: true,
      writable: true,
      configurable: true,
    })
  }
  ancestors.delete(value)
  return Object.freeze(copy)
}

/**
 * Snapshot of the committed filters for a query selection: active column
 * filter entries in order (clear sentinels dropped) and the global filter
 * with `undefined` and `''` normalized to `null`.
 */
export function snapshotSelectionQuery(
  columnFilters: readonly DataTableColumnFilter[],
  globalFilter: unknown,
): SelectionQuerySnapshot {
  const entries: DataTableColumnFilter[] = []
  for (const entry of toRaw(columnFilters)) {
    const raw = toRaw(entry)
    if (!isActiveDataTableFilter(raw.value)) continue
    try {
      const value = snapshotValue(raw.value, new Set())
      entries.push(Object.freeze({ id: raw.id, value }))
    } catch (error) {
      if (!(error instanceof UnsupportedFilterValue)) throw error
      return { ok: false, source: `column "${raw.id}"`, type: error.type }
    }
  }
  let global: unknown = null
  if (isActiveDataTableFilter(globalFilter)) {
    try {
      global = snapshotValue(globalFilter, new Set())
    } catch (error) {
      if (!(error instanceof UnsupportedFilterValue)) throw error
      return { ok: false, source: 'globalFilter', type: error.type }
    }
  }
  return {
    ok: true,
    query: Object.freeze({
      columnFilters: Object.freeze(entries),
      globalFilter: global,
    }),
  }
}

/** Structural equality over snapshot values (primitives, arrays, plain objects). */
function sameSnapshotValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true
  if (
    typeof left !== 'object' ||
    typeof right !== 'object' ||
    left === null ||
    right === null
  ) {
    return false
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) return false
    if (left.length !== right.length) return false
    return left.every((item, index) => sameSnapshotValue(item, right[index]))
  }
  const leftRecord = left as Record<string, unknown>
  const rightRecord = right as Record<string, unknown>
  const leftKeys = Object.keys(leftRecord)
  if (leftKeys.length !== Object.keys(rightRecord).length) return false
  return leftKeys.every(
    (key) =>
      Object.prototype.hasOwnProperty.call(rightRecord, key) &&
      sameSnapshotValue(leftRecord[key], rightRecord[key]),
  )
}

/**
 * Whether the live filters still describe `query` (spec "A filter change").
 * The live filters go through the same canonicalization as the snapshot, so a
 * new `Date` with the same time, a `Date` replaced by its ISO string, or a
 * live `-0` all compare equal. Live filters that cannot be snapshotted
 * compare unequal: when in doubt the rule clears.
 */
export function filtersMatchSelectionQuery(
  columnFilters: readonly DataTableColumnFilter[],
  globalFilter: unknown,
  query: DataTableSelectionQuery,
): boolean {
  const live = snapshotSelectionQuery(columnFilters, globalFilter)
  if (!live.ok) return false
  const stored = query.columnFilters
  return (
    live.query.columnFilters.length === stored.length &&
    live.query.columnFilters.every(
      (entry, index) =>
        entry.id === stored[index]?.id &&
        sameSnapshotValue(entry.value, stored[index].value),
    ) &&
    sameSnapshotValue(live.query.globalFilter, query.globalFilter)
  )
}

/**
 * Query-mode row ids must survive `JSON.stringify`: `NaN` and the infinities
 * become `null`, and the server could then fail to exclude an unchecked row.
 */
export function isSendableRowId(rowId: DataTableRowId): boolean {
  return typeof rowId === 'string' || Number.isFinite(rowId)
}

function sameIds(
  left: readonly DataTableRowId[],
  right: readonly DataTableRowId[],
): boolean {
  return (
    left.length === right.length &&
    left.every((id, index) => Object.is(id, right[index]))
  )
}

/**
 * Content equality of two selections. A controlled v-model echo or a parent
 * that copies the emitted value keeps an announcement; any other difference
 * means the announced state is gone.
 */
export function sameSelection(
  left: DataTableSelection,
  right: DataTableSelection,
): boolean {
  if (left === right) return true
  if (left.mode === 'ids') {
    return right.mode === 'ids' && sameIds(left.ids, right.ids)
  }
  return (
    right.mode === 'query' &&
    left.query === right.query &&
    left.matchCount === right.matchCount &&
    left.matchCountExact === right.matchCountExact &&
    sameIds(left.excludedIds, right.excludedIds)
  )
}

function formatCount(count: number): string {
  // Runtime default locale (spec "Default strings"); produced only after a
  // user action, so it cannot cause a hydration mismatch.
  return new Intl.NumberFormat().format(count)
}

/** Default `messages.rangeSelected` (English) of the preset. */
export function defaultRangeSelectedMessage(
  count: number,
  selected: boolean,
): string {
  return selected
    ? `${formatCount(count)} more rows selected`
    : `${formatCount(count)} rows cleared`
}

/**
 * Default `selectionAnnouncementLabel` (English). Matches the worked trace in
 * the spec: "25 rows selected. All 2,300 matching rows can be selected.",
 * "All 2,300 matching rows selected.", "Selection cleared.", and "Selection
 * cleared because the filter changed." Estimated totals read "about".
 */
export function defaultSelectionAnnouncementLabel(
  context: DataTableSelectionAnnouncementContext,
): string {
  const matches = formatCount(context.matchCount)
  const rowWord = context.matchCount === 1 ? 'row' : 'rows'
  switch (context.reason) {
    case 'page-selected': {
      const selected = `${formatCount(context.count)} ${context.count === 1 ? 'row' : 'rows'} selected.`
      return context.matchCountExact
        ? `${selected} All ${matches} matching ${rowWord} can be selected.`
        : `${selected} About ${matches} matching ${rowWord} can be selected.`
    }
    case 'all-matching':
      return context.matchCountExact
        ? `All ${matches} matching ${rowWord} selected.`
        : `About ${matches} matching ${rowWord} selected.`
    case 'cleared':
      return 'Selection cleared.'
    case 'filter-changed':
      return 'Selection cleared because the filter changed.'
  }
}
