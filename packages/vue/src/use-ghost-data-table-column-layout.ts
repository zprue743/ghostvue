import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue'

import { useControllableState } from './use-controllable-state'

/*
 * Column visibility and order for a DataTable (DataTable spec "Column layout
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
}

/** One column of a chooser, from {@link useGhostDataTableColumnLayout}. */
export interface DataTableColumnLayoutItem {
  id: string
  /** The column's `header`, or its id. */
  label: string
  visible: boolean
  /** `false` for an always visible column, a hidden one, and the last visible one. */
  canHide: boolean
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
  /** Moves a column to an index of `items`, clamped to its ends. */
  moveColumn: (id: string, toIndex: number) => boolean
  /** Requests `{ order: [], hidden: [] }`: every column, in definition order. */
  resetLayout: () => void
}

const emptyLayout = (): DataTableColumnLayout => ({ order: [], hidden: [] })

/**
 * Owns which columns a DataTable renderer shows and in what order, controlled
 * or uncontrolled, and matches a saved layout to columns that changed since it
 * was saved. Hiding or moving a column never changes sorting, filters or
 * selection.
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

    const hidden = known(stored.value.hidden)
    // A table without columns cannot be used or repaired from its header, so
    // the first column loses its hidden mark rather than only being shown.
    const allHidden = order.every(
      (id) => hidden.includes(id) && !locked.value.has(id),
    )
    return {
      order,
      hidden: allHidden ? hidden.filter((id) => id !== order[0]) : hidden,
    }
  })

  const items = computed((): readonly DataTableColumnLayoutItem[] => {
    const { order, hidden } = layout.value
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
      const { order, hidden } = layout.value
      const item = items.value.find((entry) => entry.id === id)
      // Showing looks at the saved choice, not at `item.visible`: an always
      // visible column can still be saved as hidden.
      if (visible ? !hidden.includes(id) : !item?.canHide) return false
      stored.value = {
        order,
        hidden: visible
          ? hidden.filter((entry) => entry !== id)
          : [...hidden, id],
      }
      return true
    },
    moveColumn(id, toIndex) {
      const { order, hidden } = layout.value
      const from = order.indexOf(id)
      const to = Math.min(order.length - 1, Math.max(0, Math.trunc(toIndex)))
      if (from < 0 || Number.isNaN(to) || from === to) return false
      const next = order.filter((entry) => entry !== id)
      next.splice(to, 0, id)
      stored.value = { order: next, hidden }
      return true
    },
    resetLayout() {
      stored.value = emptyLayout()
    },
  }
}
