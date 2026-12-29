<script setup lang="ts" generic="TData">
import {
  computed,
  mergeProps,
  onMounted,
  renderSlot,
  useAttrs,
  useTemplateRef,
  watch,
  type FunctionalComponent,
} from 'vue'

import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { logGhostCode } from './dev-codes'
import { useDataGridColumnSizing } from './data-grid-column-sizing'
import type {
  DataGridCellKey,
  DataGridColumnDef,
  GhostDataGridEmits,
  GhostDataGridExposed,
  GhostDataGridProps,
  GhostDataGridSlots,
} from './ghost-data-grid'
import type { DataTableRow } from './ghost-data-table'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useDataGridController } from './use-ghost-data-grid'
import { useGhostId } from './use-ghost-id'

/*
 * Headless renderer over `useGhostDataGrid` (docs/components/data-grid-spec.md,
 * "Rendering and customization"): a native `<table role="grid">` followed by
 * a visually hidden polite status element, which cannot live inside the grid.
 *
 * The markup reuses the GhostTable class hooks (`ghost-table`,
 * `ghost-table-row`, `ghost-table-header-cell`, `ghost-table-cell`) so table
 * styling stays consistent, but renders native elements rather than the
 * GhostTable part components: those parts force their own `data-part` values
 * (`root`, `header-cell`), which would overwrite the grid's public styling
 * hooks (`grid`, `columnheader`, `cell`).
 *
 * With a `rowWindow` the table lies in an element that scrolls
 * (docs/components/data-grid-spec.md#grid-row-window).
 *
 * All fallthrough attributes, including `aria-label`, `aria-labelledby`,
 * `class`, and `style`, go to the grid element.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostDataGridProps<TData> & /* @vue-ignore */ GhostHostAttributes<'table'>
  >(),
  {
    cellErrors: () => [],
  },
)

const emit = defineEmits<GhostDataGridEmits>()

const slots = defineSlots<GhostDataGridSlots>()

const attrs = useAttrs()

const grid = useDataGridController<TData>({
  data: () => props.data,
  columns: () => props.columns,
  getRowId: (row, index) => props.getRowId(row, index),
  cellErrors: () => props.cellErrors,
  editOnType: () => props.editOnType,
  ranges: () => props.ranges,
  rowWindow: () => props.rowWindow,
  onEditRequest: (request) => {
    emit('editRequest', request)
  },
})

const bodyRef = useTemplateRef<HTMLElement>('bodyRef')
const sizing = useDataGridColumnSizing(
  props,
  bodyRef,
  () => grid.columns.value.map((column) => column.id),
  grid.isScrollKept,
)

const { mountedRows } = grid

/**
 * Without a row window there is no element around the table. `renderSlot` keeps
 * what the compiler knows about the table, which makes updates faster.
 */
const TableOnly: FunctionalComponent = (_props, { slots }) => {
  const { children } = renderSlot(slots, 'default')
  return Array.isArray(children) ? children[0] : undefined
}

const emptyId = useGhostId('ghost-data-grid-empty')

const gridAttrs = computed(() => {
  const merged: Record<string, unknown> = mergeProps(attrs, {
    class: 'ghost-table',
    'data-ghost-table': '',
    ...grid.getGridProps(),
    // An undefined style would become an empty `style` attribute.
    ...(sizing.value && { style: sizing.value.tableStyle }),
    // For a render that changes the content of no cell.
    onVnodeUpdated: grid.settleControl,
  })
  if (!grid.hasDataCell.value) {
    // The focused empty grid describes itself with its empty state.
    const described = attrs['aria-describedby']
    merged['aria-describedby'] =
      typeof described === 'string' && described
        ? `${described} ${emptyId.value}`
        : emptyId.value
  }
  return merged
})

const isRowHeader = (column: DataGridColumnDef<TData>) =>
  column === grid.rowHeaderColumn.value

const cellOf = (
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
): DataGridCellKey => ({ rowId: entry.rowId, columnId: column.id })

function cellBindings(
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
) {
  return {
    ...grid.getCellProps(cellOf(entry, column)),
    ...sizing.value?.getCellProps(column.id),
    class: 'ghost-table-cell',
    scope: isRowHeader(column) ? 'row' : undefined,
  }
}

/**
 * The content of a cell. Without an entry it is that of a total, which gets the
 * rows, or of a header with controls. It is a component, so an arrow key renders
 * no content again: only new data, new columns and what the content itself reads
 * do.
 */
const CellContent: FunctionalComponent<{
  entry?: DataTableRow<TData>
  column: DataGridColumnDef<TData>
  rows?: readonly DataTableRow<TData>[]
}> = ({ entry, column, rows }) => {
  const content = entry
    ? column.cell
      ? column.cell(grid.getCellContext(entry, column))
      : grid.getCellText(entry, column)
    : rows
      ? column.footerCell?.({ column, rows })
      : column.headerCell?.({
          column,
          label: column.header,
          controlTabindex: grid.getHeaderControlTabindex(column.id),
        })
  // The server renders nothing for an empty text, which hydration misses.
  return content === '' ? null : content
}
CellContent.props = ['entry', 'column', 'rows']

const totalBindings = (column: DataGridColumnDef<TData>) =>
  mergeProps(
    grid.getFooterCellProps(column.id),
    sizing.value?.getCellProps(column.id) ?? {},
    mountedRows?.totalCellProps ?? {},
  )

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.rowWindow,
    () => {
      logGhostCode('GHOST166')
    },
    { once: true },
  )
  onMounted(() => {
    if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
      logGhostCode('GHOST020')
    }
  })
  let warnedEmpty = false
  watch(
    () => !grid.hasDataCell.value && !slots.empty,
    (missing) => {
      if (!missing || warnedEmpty) return
      warnedEmpty = true
      logGhostCode('GHOST024')
    },
    { immediate: true },
  )
}

defineExpose<GhostDataGridExposed>({
  focusCell: grid.focusCell,
})
</script>

<template>
  <component
    :is="mountedRows ? 'div' : TableOnly"
    v-bind="mountedRows?.getViewportProps($attrs, viewportAttrs)"
  >
    <table v-bind="gridAttrs">
      <colgroup v-if="sizing">
        <col
          v-for="(size, index) in sizing.cols"
          :key="index"
          :style="{ width: size }"
        />
      </colgroup>
      <thead v-if="grid.columns.value.length > 0" class="ghost-table-head">
        <tr
          role="row"
          v-bind="mountedRows?.getRowProps(null)"
          class="ghost-table-row"
          data-part="row"
        >
          <th
            v-for="column in grid.columns.value"
            :key="column.id"
            v-bind="{
              ...grid.getHeaderCellProps(column.id),
              ...sizing?.getCellProps(column.id),
            }"
            class="ghost-table-header-cell"
          >
            <CellContent
              v-if="column.headerCell"
              :column="column"
              @vue:updated="grid.settleControl"
            />
            <template v-else>{{ column.header }}</template>
          </th>
        </tr>
      </thead>
      <tbody ref="bodyRef" class="ghost-table-body">
        <template v-if="grid.hasDataCell.value">
          <tr
            v-for="(entry, index) in grid.bodyRows.value"
            :key="'size' in entry ? Symbol.for(entry.key) : entry.rowId"
            v-bind="
              'size' in entry
                ? mountedRows?.getSpaceProps(index)
                : grid.getRowProps(entry.rowId)
            "
            :class="'size' in entry ? undefined : 'ghost-table-row'"
          >
            <td
              v-if="'size' in entry"
              v-bind="mountedRows?.getSpaceCellProps(entry.size)"
            />
            <template v-else>
              <component
                :is="isRowHeader(column) ? 'th' : 'td'"
                v-for="column in grid.columns.value"
                :key="column.id"
                v-bind="cellBindings(entry, column)"
              >
                <input
                  v-if="grid.isEditingCell(cellOf(entry, column))"
                  v-bind="grid.getEditorProps()"
                />
                <CellContent
                  v-else
                  :entry="entry"
                  :column="column"
                  @vue:updated="grid.settleControl"
                />
                <template v-if="grid.getCellError(cellOf(entry, column))">{{
                  // The text of the cell reads "3 Build estimate not saved: …".
                  ' '
                }}</template>
                <span
                  v-if="grid.getCellError(cellOf(entry, column))"
                  :id="grid.getCellErrorId(cellOf(entry, column))"
                  data-part="cell-error"
                >
                  {{ grid.getCellError(cellOf(entry, column)) }}
                </span>
              </component>
            </template>
          </tr>
        </template>
        <tr v-else role="row" class="ghost-table-row" data-part="row">
          <td
            :id="emptyId"
            role="gridcell"
            :colspan="Math.max(1, grid.columns.value.length)"
            class="ghost-table-cell"
            data-part="empty"
          >
            <slot name="empty" />
          </td>
        </tr>
      </tbody>
      <tfoot v-if="grid.hasTotal.value" class="ghost-table-foot">
        <tr
          role="row"
          v-bind="mountedRows?.getRowProps(false)"
          class="ghost-table-row"
          data-part="row"
        >
          <component
            :is="column.footerCell && isRowHeader(column) ? 'th' : 'td'"
            v-for="column in grid.columns.value"
            :key="column.id"
            v-bind="totalBindings(column)"
            class="ghost-table-cell"
            :scope="
              column.footerCell && isRowHeader(column) ? 'row' : undefined
            "
          >
            <CellContent
              v-if="column.footerCell"
              :column="column"
              :rows="grid.rows.value"
            />
          </component>
        </tr>
      </tfoot>
    </table>
  </component>
  <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">
    {{ grid.statusMessage.value }}
  </GhostVisuallyHidden>
</template>
