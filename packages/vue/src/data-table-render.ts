import {
  h,
  toDisplayString,
  type FunctionalComponent,
  type VNodeChild,
} from 'vue'

import GhostTableCell from './GhostTableCell.vue'
import GhostTableFoot from './GhostTableFoot.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'
import type { DataTableColumnSizing } from './data-table-column-sizing'
import type {
  DataTableFooterRowProps,
  DataTableHeaderCellProps,
  DataTableHeaderRowProps,
  DataTableRow,
  DataTableRowId,
  DataTableRowProps,
  DataTableSlotRow,
  DataTableSortButtonProps,
  DataTableSortDescriptionContext,
  DataTableSortDirection,
  DataTableSpacerKey,
  DataTableTableRootProps,
  DataTableVirtualSpacerProps,
  GhostDataTableSlotProps,
} from './ghost-data-table'

/*
 * Rendering model shared by the default renderers (GhostDataTableTable and
 * GhostDataTablePreset). Both read the root's slot bindings and map them onto
 * the same header, sort button, and cell contract, so the two cannot drift
 * apart. Internal: not exported from the package entry.
 */

/** A multi-sort rank description, rendered outside the `<table>`. */
export interface DataTableRenderedSortDescription {
  id: string
  text: string
}

export interface DataTableRenderedHeader {
  id: string
  /** Never empty: falls back to the column id, so no `<th>` is blank. */
  label: string
  canSort: boolean
  headerCellProps: DataTableHeaderCellProps
  sortButtonProps: DataTableSortButtonProps
  /**
   * Decorative rank badge text while more than one column is sorted with
   * `enableMultiSort`. Render it `aria-hidden` so it never joins the name.
   */
  sortPriorityBadge: string | undefined
  /** Description the sort button points at, under the same condition. */
  sortDescription: DataTableRenderedSortDescription | undefined
  toggleSort: (event?: MouseEvent | KeyboardEvent) => void
}

/** Multi-sort description inputs for {@link renderDataTable}. */
export interface DataTableRenderSortOptions {
  /** SSR-stable id prefix of the renderer (`useId`-based). */
  baseId: string
  /** Active sort entries in the root, so ranks read "2 of 3". */
  total: number
  describe: (context: DataTableSortDescriptionContext) => string
}

export interface DataTableRenderedCell {
  columnId: string
  /** The cell of the `rowHeader` column, which names its row. */
  isRowHeader: boolean
  /** Built on demand, so `value` is read only when a slot renders it. */
  slotProps: () => Record<string, unknown>
  /** Column `cell` hook output, or the display string of the value. */
  render: () => VNodeChild
}

export type DataTableRenderedRow<TRowExtra> = TRowExtra & {
  rowId: DataTableRowId
  rowProps: DataTableRowProps
  cells: DataTableRenderedCell[]
}

/** A spacer row standing in for unmounted rows (virtualization). */
export interface DataTableRenderedSpacer {
  type: 'spacer'
  key: DataTableSpacerKey
  spacerProps: DataTableVirtualSpacerProps
}

/** One body entry in DOM order: a rendered row or a spacer. */
export type DataTableRenderedItem<TRowExtra> =
  | (DataTableRenderedRow<TRowExtra> & {
      type: 'row'
      key: DataTableRowId
    })
  | DataTableRenderedSpacer

/** The total row: one cell for each data column, empty without `render`. */
export interface DataTableRenderedFoot {
  rowProps: DataTableFooterRowProps
  /** Inside a viewport, where the row stays in view. */
  isSticky: boolean
  cells: {
    id: string
    isRowHeader: boolean
    render: (() => VNodeChild) | undefined
  }[]
}

export interface DataTableRenderedTable<TRowExtra> {
  tableRootProps: DataTableTableRootProps
  headerRowProps: DataTableHeaderRowProps
  headers: DataTableRenderedHeader[]
  /** Only while a rendered column has a `footerCell` and a row is shown. */
  foot: DataTableRenderedFoot | undefined
  /**
   * `virtualItems` rendered in DOM order; empty unless `body` is `'items'`.
   * Outside a viewport it holds every row and no spacers.
   */
  items: DataTableRenderedItem<TRowExtra>[]
}

/** Keeps `ids` order and drops ids the root does not have. */
function pick<T>(
  items: readonly T[],
  idOf: (item: T) => string,
  ids: readonly string[] | undefined,
): T[] {
  if (!ids) return [...items]
  const byId = new Map(items.map((item) => [idOf(item), item]))
  return ids.flatMap((id) => {
    const item = byId.get(id)
    return item === undefined ? [] : [item]
  })
}

/** An empty or missing header falls back to the id, so no `<th>` is blank. */
function headerLabel(header: string | undefined, id: string): string {
  return header === undefined || header === '' ? id : header
}

/**
 * Description for one sorted header, only while more than one column is
 * sorted: with a single sort, `aria-sort` on the `<th>` already says it all,
 * so single-column output matches phase one exactly.
 */
function sortDescription(
  sort: DataTableRenderSortOptions | undefined,
  columnId: string,
  label: string,
  direction: DataTableSortDirection,
  priority: number | undefined,
): DataTableRenderedSortDescription | undefined {
  if (!sort || sort.total < 2 || direction === false || !priority) {
    return undefined
  }
  return {
    // encodeURIComponent keeps the IDREF free of spaces.
    id: `${sort.baseId}-sort-${encodeURIComponent(columnId)}`,
    text: sort.describe({
      columnId,
      label,
      direction,
      priority,
      total: sort.total,
    }),
  }
}

function renderRow<TData, TRowExtra>(
  bindings: GhostDataTableSlotProps<TData>,
  row: DataTableSlotRow<TData>,
  ids: readonly string[] | undefined,
  rowHeaderId: string | undefined,
  extendRow: (row: DataTableSlotRow<TData>) => TRowExtra,
): DataTableRenderedRow<TRowExtra> {
  return {
    ...extendRow(row),
    rowId: row.rowId,
    rowProps: bindings.getRowProps(row.rowId),
    cells: pick(row.cells, (cell) => cell.column.id, ids).map((cell) => ({
      columnId: cell.column.id,
      isRowHeader: cell.column.id === rowHeaderId,
      slotProps: () => {
        const value = cell.getValue()
        return {
          row: cell.row,
          rowId: cell.rowId,
          rowIndex: cell.rowIndex,
          column: cell.column,
          value,
          getValue: () => value,
        }
      },
      render: () => {
        const hook = cell.column.cell
        return hook ? hook(cell) : toDisplayString(cell.getValue())
      },
    })),
  }
}

/**
 * Maps root bindings onto rendered headers and rows. `ids` picks and orders
 * columns (every root column when omitted). `extendRow` adds renderer-specific
 * fields to each body row while the row's typed bindings are still in scope.
 * `sort` turns on multi-sort descriptions and rank badges. `body` picks the
 * body source: `'items'` (`virtualItems`, so only
 * mounted rows build cells), or `'none'` (headers and table props only).
 * `matchingRows` is what a `footerCell` adds up.
 */
export function renderDataTable<TData, TRowExtra>(
  bindings: GhostDataTableSlotProps<TData>,
  ids: readonly string[] | undefined,
  extendRow: (row: DataTableSlotRow<TData>) => TRowExtra,
  sort: DataTableRenderSortOptions | undefined,
  body: 'items' | 'none',
  matchingRows: () => readonly DataTableRow<TData>[],
): DataTableRenderedTable<TRowExtra> {
  const headers = pick(bindings.headers, (header) => header.id, ids)
  // From every column of the root, not only the rendered ones: while the
  // named column is hidden, no other one takes over.
  const rowHeaderId = bindings.headers.find(
    (header) => header.column.rowHeader,
  )?.id
  return {
    tableRootProps: bindings.tableRootProps,
    headerRowProps: bindings.headerRowProps,
    headers: headers.map((header) => {
      const label = headerLabel(header.column.header, header.id)
      const description = sortDescription(
        sort,
        header.id,
        label,
        header.sortDirection,
        header.sortPriority,
      )
      return {
        id: header.id,
        label,
        canSort: header.canSort,
        headerCellProps: bindings.getHeaderCellProps(header.id),
        sortButtonProps: bindings.getSortButtonProps(
          header.id,
          description ? { describedById: description.id } : undefined,
        ),
        sortPriorityBadge: description
          ? String(header.sortPriority)
          : undefined,
        sortDescription: description,
        toggleSort: header.toggleSort,
      }
    }),
    foot:
      bindings.rows.length > 0 &&
      headers.some(({ column }) => column.footerCell)
        ? {
            rowProps: bindings.getFooterRowProps(0),
            isSticky: bindings.isVirtualized,
            cells: headers.map(({ id, column }) => ({
              id,
              // Only with a `footerCell`, so no header cell is ever empty.
              isRowHeader: id === rowHeaderId && Boolean(column.footerCell),
              render:
                column.footerCell &&
                (() => column.footerCell?.({ column, rows: matchingRows() })),
            })),
          }
        : undefined,
    items:
      body === 'items'
        ? bindings.virtualItems.map((item): DataTableRenderedItem<TRowExtra> =>
            item.type === 'spacer'
              ? {
                  type: 'spacer',
                  key: item.key,
                  spacerProps: item.spacerProps,
                }
              : {
                  ...renderRow(bindings, item.row, ids, rowHeaderId, extendRow),
                  type: 'row',
                  key: item.key,
                },
          )
        : [],
  }
}

/**
 * The header row of the default renderers. `listed` is `headerControls`. A
 * listed header gets its label as `aria-label`, because the control's own name
 * would otherwise join the name that is read for every cell in the column.
 * Called from the template, because the slots object is not reactive.
 */
export function renderDataTableHeaders(
  headers: readonly DataTableRenderedHeader[],
  slots: DataTableRuntimeSlots,
  listed: readonly string[] | undefined,
  disabled: boolean,
  sizing: DataTableColumnSizing | undefined,
): {
  header: DataTableRenderedHeader
  control: (() => VNodeChild) | undefined
  cellProps: Record<string, unknown>
}[] {
  const slot = slots['headerControl']
  return headers.map((header) => {
    const { id, label } = header
    const control =
      slot && listed?.includes(id)
        ? () => slot({ columnId: id, label, disabled })
        : undefined
    return {
      header,
      control,
      cellProps: {
        ...header.headerCellProps,
        ...(control && { 'aria-label': label, 'data-header-control': '' }),
        ...sizing?.cells.get(id),
      },
    }
  })
}

type DataTableRuntimeSlots = Readonly<
  Record<string, ((props: Record<string, unknown>) => VNodeChild) | undefined>
>

/*
 * A `#<columnId>` slot wins over the column `cell` hook, which wins over the
 * plain value. Slots are looked up at render time because the slot object is
 * not reactive.
 */
export function renderDataTableCell(
  slots: DataTableRuntimeSlots,
  cell: DataTableRenderedCell,
): VNodeChild {
  const slot = slots[cell.columnId]
  return slot ? slot(cell.slotProps()) : cell.render()
}

/*
 * Renders one cell's content (a string, VNode, array, or nothing). The
 * template passes a fresh closure each render, so the cell always updates with
 * the table; reactive reads inside a slot or `cell` hook also re-render just
 * this cell.
 */
export const DataTableCellContent: FunctionalComponent<{
  render: () => VNodeChild
}> = (cellProps) => cellProps.render()
DataTableCellContent.props = ['render']

/**
 * The total row. `controls` is the number of selection and details columns,
 * whose cells are empty. The cells stick, not the row, because a pinned cell
 * sticks to two edges.
 */
export const DataTableFoot: FunctionalComponent<{
  foot: DataTableRenderedFoot
  sizing: DataTableColumnSizing | undefined
  controls?: number
}> = ({ foot, sizing, controls = 0 }) => {
  const cell = (
    key: string | number,
    render?: () => VNodeChild,
    isRowHeader?: boolean,
  ) => {
    const pinned = sizing?.cells.get(key)
    return h(
      isRowHeader ? GhostTableHeaderCell : GhostTableCell,
      {
        key,
        ...(isRowHeader && { scope: 'row' as const }),
        ...pinned,
        style: [
          pinned?.style,
          foot.isSticky && { position: 'sticky', insetBlockEnd: 0 },
        ],
      },
      () => render && h(DataTableCellContent, { render }),
    )
  }
  return h(GhostTableFoot, null, () =>
    h(GhostTableRow, foot.rowProps, () => [
      ...Array.from({ length: controls }, (_, index) => cell(index)),
      ...foot.cells.map(({ id, render, isRowHeader }) =>
        cell(id, render, isRowHeader),
      ),
    ]),
  )
}

/** Sort button listeners, from {@link createDataTableSortActivation}. */
export interface DataTableSortActivation {
  keydown: (columnId: string, event: KeyboardEvent) => void
  click: (header: DataTableRenderedHeader, event: MouseEvent) => void
  blur: (columnId: string) => void
}

/**
 * Sort button activation for the default renderers (spec "`Shift+Space`
 * activation and focus stability"). A native button clicks on `Enter`
 * keydown but on `Space` keyup, so a user who lets go of `Shift` just before
 * `Space` gets a click without `shiftKey`. The renderers remember the
 * activating keydown and test that event instead, then forget it on the
 * click or when the button loses focus. Pointer clicks test the click itself.
 */
export function createDataTableSortActivation(): DataTableSortActivation {
  const pending = new Map<string, KeyboardEvent>()
  return {
    keydown(columnId, event) {
      if (event.key !== 'Enter' && event.key !== ' ') return
      // Holding Space auto-repeats keydown until the keyup click. Keep the
      // first press so a repeat after Shift is released cannot drop it.
      if (event.repeat && pending.has(columnId)) return
      pending.set(columnId, event)
    },
    click(header, event) {
      const keyboardEvent = pending.get(header.id)
      pending.delete(header.id)
      header.toggleSort(keyboardEvent ?? event)
    },
    blur(columnId) {
      pending.delete(columnId)
    },
  }
}

/** A header's label or sort button, and its `#headerControl` beside it. */
export const DataTableHeaderContent: FunctionalComponent<{
  header: DataTableRenderedHeader
  activation: DataTableSortActivation
  control?: (() => VNodeChild) | undefined
}> = ({ header, activation, control }) => {
  const { id, label, sortPriorityBadge } = header
  const content = header.canSort
    ? h(
        'button',
        {
          'data-part': 'sort-button',
          ...header.sortButtonProps,
          onClick: (event: MouseEvent) => {
            activation.click(header, event)
          },
          onKeydown: (event: KeyboardEvent) => {
            activation.keydown(id, event)
          },
          onBlur: () => {
            activation.blur(id)
          },
        },
        [
          label,
          sortPriorityBadge &&
            h(
              'span',
              { 'aria-hidden': 'true', 'data-part': 'sort-priority' },
              sortPriorityBadge,
            ),
        ],
      )
    : label
  return control
    ? [content, h('span', { 'data-part': 'header-control' }, [control()])]
    : content
}
DataTableHeaderContent.props = ['header', 'activation', 'control']

/**
 * Listeners that tell whether `Shift` was held when a row checkbox was
 * activated (spec "Shift range selection"). The change that follows the click
 * takes the answer with `takeHeld`. As for sort buttons, the `Space` keydown decides,
 * because the click comes on keyup, when `Shift` may already be up.
 */
export function createDataTableRangeActivation(): {
  listeners: Record<string, (event: never) => void>
  takeHeld: () => boolean
} {
  let pressed: boolean | undefined
  let held = false
  return {
    listeners: {
      keydown(event: KeyboardEvent) {
        if (event.key === ' ' && !event.repeat) pressed = event.shiftKey
      },
      click(event: MouseEvent) {
        held = pressed ?? event.shiftKey
        pressed = undefined
      },
      blur() {
        pressed = undefined
      },
    },
    takeHeld() {
      const taken = held
      held = false
      return taken
    },
  }
}
