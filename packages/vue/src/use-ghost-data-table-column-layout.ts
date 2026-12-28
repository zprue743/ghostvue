import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'

import { isColumnWidth } from './data-table-column-sizing'
import { useControllableState } from './use-controllable-state'

/*
 * Column visibility, order, widths and pins for a DataTable (DataTable spec "Column layout
 * helper"). A separate import: `GhostDataTable` does not use it, so a table
 * without a column chooser does not pay for it. It renders nothing and never
 * touches the table's own state; an app passes `visibleColumns` to a renderer.
 */

/** A user's column preference. Plain JSON, so an app can store it. */
export interface DataTableColumnLayout {
  /** Column ids in display order, hidden ones included. */
  order: string[]
  /** Ids the user has hidden. */
  hidden: string[]
  /** Width in pixels by column id. Absent until a column has been resized. */
  widths?: Record<string, number>
  /** Pinned edge by column id. Absent until a column has been pinned. */
  pinned?: Record<string, 'start' | 'end'>
}

/** One column of a chooser, from {@link useGhostDataTableColumnLayout}. */
export interface DataTableColumnLayoutItem {
  id: string
  /** The column's `header`, or its id. */
  label: string
  visible: boolean
  /** `false` for an always visible column, a hidden one, and the last visible one. */
  canHide: boolean
  /** The edge the column is pinned to. */
  pinned: 'start' | 'end' | undefined
}

/** The part of a column definition the layout reads. */
export interface DataTableColumnLayoutColumn {
  readonly id: string
  readonly header?: string
}

export interface UseGhostDataTableColumnLayoutOptions<
  TColumns extends readonly DataTableColumnLayoutColumn[],
> {
  /** The columns given to `GhostDataTable`. Never mutated. */
  columns: MaybeRefOrGetter<TColumns>
  /**
   * Controlled layout. Start with `{ order: [], hidden: [] }`, not
   * `undefined`, when a stored layout loads later.
   */
  layout?: MaybeRefOrGetter<DataTableColumnLayout | undefined>
  /** Initial layout when uncontrolled. Later changes are ignored. */
  defaultLayout?: MaybeRefOrGetter<DataTableColumnLayout | undefined>
  /** Receives each requested layout: a new object, once per action. */
  onLayoutChange?: (layout: DataTableColumnLayout) => void
  /** Columns that show, and cannot be hidden, whatever the layout says. */
  alwaysVisible?: MaybeRefOrGetter<readonly string[] | undefined>
}

export interface UseGhostDataTableColumnLayoutReturn<
  TColumns extends readonly DataTableColumnLayoutColumn[],
> {
  /** The stored layout matched to the current columns. */
  layout: ComputedRef<DataTableColumnLayout>
  /** Pass to the renderer's `columns` prop. Keeps the slot types of `columns`. */
  visibleColumns: ComputedRef<TColumns[number][]>
  /** Every column in order, for a chooser. */
  items: ComputedRef<readonly DataTableColumnLayoutItem[]>
  /**
   * Shows or hides a column. Returns `false` when nothing was requested, for
   * example when hiding the last visible column.
   */
  setColumnVisible: (id: string, visible: boolean) => boolean
  /**
   * Moves a column to an index of `items`, clamped to the ends of its own
   * group: pinned to the start, not pinned, or pinned to the end.
   */
  moveColumn: (id: string, toIndex: number) => boolean
  /**
   * Stores the widths that `GhostDataTableColumnResizer` emits, or your own.
   * Entries for unknown columns are dropped.
   */
  setColumnWidths: (widths: Readonly<Record<string, number>>) => void
  /**
   * Pins a column to an edge, or unpins it with `undefined`. Returns `false`
   * when nothing was requested.
   */
  setColumnPinned: (id: string, side: 'start' | 'end' | undefined) => boolean
  /**
   * Requests `{ order: [], hidden: [] }`: every column, in definition order,
   * without widths and pins.
   */
  resetLayout: () => void
}

/** Entries of known columns that `isValid` accepts, or nothing. */
function pickEntries<Value>(
  record: Readonly<Record<string, unknown>> | undefined,
  ids: readonly string[],
  isValid: (value: unknown) => value is Value,
): Record<string, Value> | undefined {
  const entries = ids.flatMap((id): [string, Value][] => {
    const value = record?.[id]
    return isValid(value) ? [[id, value]] : []
  })
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

const isSide = (value: unknown): value is 'start' | 'end' =>
  value === 'start' || value === 'end'

const emptyLayout = (): DataTableColumnLayout => ({ order: [], hidden: [] })

/**
 * Owns which columns a DataTable renderer shows, in what order, how wide and
 * pinned to which edge, controlled or uncontrolled, and matches a saved layout
 * to columns that changed since it was saved. Changing the layout never changes
 * sorting, filters or selection.
 */
export function useGhostDataTableColumnLayout<
  TColumns extends readonly DataTableColumnLayoutColumn[],
>(
  options: UseGhostDataTableColumnLayoutOptions<TColumns>,
): UseGhostDataTableColumnLayoutReturn<TColumns> {
  const stored = useControllableState<DataTableColumnLayout>({
    prop: () => toValue(options.layout),
    defaultValue: () => toValue(options.defaultLayout) ?? emptyLayout(),
    onChange: (layout) => options.onLayoutChange?.(layout),
  })

  const columnsById = computed(
    () =>
      new Map<string, TColumns[number]>(
        toValue(options.columns).map((column) => [column.id, column]),
      ),
  )
  const locked = computed(() => new Set(toValue(options.alwaysVisible)))

  const layout = computed((): DataTableColumnLayout => {
    const ids = [...columnsById.value.keys()]
    const known = (list: readonly string[]): string[] =>
      [...new Set(list)].filter((id) => columnsById.value.has(id))

    const order = known(stored.value.order)
    // A column added since the layout was saved goes where the developer put
    // it: after its neighbor in `columns`, which is in `order` by this point.
    ids.forEach((id, index) => {
      if (order.includes(id)) return
      const previous = ids[index - 1]
      order.splice(
        previous === undefined ? 0 : order.indexOf(previous) + 1,
        0,
        id,
      )
    })

    const widths = pickEntries(stored.value.widths, ids, isColumnWidth)
    const pinned = pickEntries(stored.value.pinned, ids, isSide)
    // Pinned columns are at their edge, so a pinned cell never leaves a gap.
    // `sort` keeps the order within each group.
    const group = (id: string): number =>
      pinned?.[id] === 'start' ? 0 : pinned?.[id] === 'end' ? 2 : 1
    order.sort((a, b) => group(a) - group(b))

    const hidden = known(stored.value.hidden)
    // A table without columns cannot be used or repaired from its header, so
    // the first column loses its hidden mark rather than only being shown.
    const allHidden = order.every(
      (id) => hidden.includes(id) && !locked.value.has(id),
    )
    return {
      order,
      hidden: allHidden ? hidden.filter((id) => id !== order[0]) : hidden,
      ...(widths ? { widths } : {}),
      ...(pinned ? { pinned } : {}),
    }
  })

  const items = computed((): readonly DataTableColumnLayoutItem[] => {
    const { order, hidden, pinned } = layout.value
    const isVisible = (id: string): boolean =>
      locked.value.has(id) || !hidden.includes(id)
    const visibleCount = order.filter(isVisible).length
    return order.map((id) => {
      const visible = isVisible(id)
      const header = columnsById.value.get(id)?.header
      return {
        id,
        // An empty header, as on an actions column, would leave no label.
        label: header === undefined || header === '' ? id : header,
        visible,
        canHide: visible && !locked.value.has(id) && visibleCount > 1,
        pinned: pinned?.[id],
      }
    })
  })

  const visibleColumns = computed(() =>
    items.value.flatMap(({ id, visible }): TColumns[number][] => {
      const column = columnsById.value.get(id)
      return visible && column ? [column] : []
    }),
  )

  return {
    layout,
    items,
    visibleColumns,
    setColumnVisible(id, visible) {
      const { hidden } = layout.value
      const item = items.value.find((entry) => entry.id === id)
      // Showing looks at the saved choice, not at `item.visible`: an always
      // visible column can still be saved as hidden.
      if (visible ? !hidden.includes(id) : !item?.canHide) return false
      stored.value = {
        ...layout.value,
        hidden: visible
          ? hidden.filter((entry) => entry !== id)
          : [...hidden, id],
      }
      return true
    },
    moveColumn(id, toIndex) {
      const { order, pinned } = layout.value
      const from = order.indexOf(id)
      const group = order.filter((entry) => pinned?.[entry] === pinned?.[id])
      const first = group[0] === undefined ? 0 : order.indexOf(group[0])
      const to = Math.min(
        first + group.length - 1,
        Math.max(first, Math.trunc(toIndex)),
      )
      if (from < 0 || Number.isNaN(to) || from === to) return false
      const next = order.filter((entry) => entry !== id)
      next.splice(to, 0, id)
      stored.value = { ...layout.value, order: next }
      return true
    },
    setColumnWidths(widths) {
      const next = { ...layout.value }
      delete next.widths
      const entries = pickEntries(widths, next.order, isColumnWidth)
      stored.value = entries ? { ...next, widths: entries } : next
    },
    setColumnPinned(id, side) {
      const { pinned: previous, ...rest } = layout.value
      if (!rest.order.includes(id) || previous?.[id] === side) return false
      const next = pickEntries({ ...previous, [id]: side }, rest.order, isSide)
      stored.value = next ? { ...rest, pinned: next } : rest
      return true
    },
    resetLayout() {
      stored.value = emptyLayout()
    },
  }
}
