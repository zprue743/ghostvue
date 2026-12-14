import { ref } from 'vue'

import {
  useGhostDataTable,
  useGhostDataTableVirtualizer,
  type DataTableColumnDef,
  type DataTableRowCountProps,
  type DataTableRowVirtualProps,
  type DataTableVirtualItem,
  type DataTableRow,
  type GhostDataTablePresetExposed,
  type GhostDataTablePresetVirtualization,
  type GhostDataTableViewportExposed,
} from '../src'

import { markUsed } from './mark-used'

/*
 * Types of the standalone virtualizer and the preset's virtualization
 * surface (virtualization spec "Testing strategy", Type). Each
 * `@ts-expect-error` fails the typecheck as unused if the guarded error
 * disappears.
 */

interface Entry {
  id: string
  label: string
}

const data = ref<Entry[]>([{ id: 'a', label: 'A' }])
const columns: DataTableColumnDef<Entry>[] = [
  { id: 'label', header: 'Label', accessorKey: 'label' },
]

const table = useGhostDataTable({
  data,
  columns,
  getRowId: (row) => row.id,
  enablePagination: false,
})

const virtualizer = useGhostDataTableVirtualizer(table, {
  columns: () => columns,
  rowHeight: 40,
  rowHeightMode: 'measured',
  label: 'Entries',
  rowHasTabbable: (row) => row.row.label.length > 0,
})

// Rows are the row model's entries, narrowed on `type`.
for (const item of virtualizer.virtualItems.value) {
  if (item.type === 'row') {
    const label: string = item.row.row.label
    const rowProps: DataTableRowVirtualProps = virtualizer.getRowVirtualProps(
      item.row.rowId,
    )
    markUsed(label, rowProps)
  } else {
    const size: number = item.size
    markUsed(size)
    // @ts-expect-error a spacer item carries no row
    markUsed(item.row)
  }
}

const items: DataTableVirtualItem<Entry, DataTableRow<Entry>>[] =
  virtualizer.virtualItems.value
const rowCount: DataTableRowCountProps = virtualizer.rowCountProps.value
const moved: boolean = virtualizer.scrollToRow('a', { align: 'start' })
markUsed(items, rowCount, moved)

// @ts-expect-error columns is required: it is how a column-set change is seen
useGhostDataTableVirtualizer(table, { rowHeight: 40 })

useGhostDataTableVirtualizer(table, {
  columns,
  rowHeight: 40,
  // @ts-expect-error rowHasTabbable reads the row model entry, not the raw row
  rowHasTabbable: (row: Entry) => row.label.length > 0,
})

// The preset's virtualization settings take only `class` and `style` for
// the viewport element.
const settings: GhostDataTablePresetVirtualization<Entry> = {
  rowHeight: 40,
  viewportAttrs: { class: 'ledger', style: { blockSize: '32rem' } },
  rowHasTabbable: (row) => row.isSelected || row.row.label === '',
}

const withRole: GhostDataTablePresetVirtualization<Entry> = {
  rowHeight: 40,
  // @ts-expect-error role, name, and tabindex stay the viewport's own
  viewportAttrs: { class: 'ledger', role: 'grid' },
}

// The preset ref has the four scroll members with the viewport's
// signatures, and neither `element` nor `range`.
declare const preset: GhostDataTablePresetExposed
const sameScrollToRow: GhostDataTableViewportExposed['scrollToRow'] =
  preset.scrollToRow
const offset: number = preset.getScrollOffset()
preset.scrollToOffset(0, { behavior: 'smooth' })
preset.invalidateTabbableCache(['a'])
// @ts-expect-error the scroll element stays internal to the preset
markUsed(preset.element)
// @ts-expect-error the range stays internal to the preset
markUsed(preset.range)

markUsed(settings, withRole, sameScrollToRow, offset)
