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
import { DataTableCellContent as CellContent } from './data-table-render'
import type {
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
  })
  if (!grid.hasDataCell.value) {
    // The focused empty grid describes itself with its empty state.
    const described = attrs['aria-describedby']
    merged['aria-describedby'] =
      typeof described === 'string' && described.length > 0
        ? `${described} ${emptyId.value}`
        : emptyId.value
  }
  return merged
})

const isRowHeader = (column: DataGridColumnDef<TData>) =>
  column === grid.rowHeaderColumn.value

function cellBindings(
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
) {
  return {
    ...grid.getCellProps({ rowId: entry.rowId, columnId: column.id }),
    ...sizing.value?.getCellProps(column.id),
    class: 'ghost-table-cell',
    scope: isRowHeader(column) ? 'row' : undefined,
  }
}

function renderHeader(column: DataGridColumnDef<TData>) {
  return () =>
    column.headerCell?.({
      column,
      label: column.header,
      controlTabindex: grid.getHeaderControlTabindex(column.id),
    })
}

function renderCell(
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
) {
  return () =>
    column.cell
      ? column.cell(grid.getCellContext(entry, column))
      : // The server renders nothing for an empty text, which hydration misses.
        grid.getCellText(entry, column) || null
}

// The template puts a space before the error text so the cell's text reads
// "3 Build estimate not saved: …" rather than running the two together.
const errorFor = (
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
) => grid.getCellContext(entry, column).error

const isEditing = (
  entry: DataTableRow<TData>,
  column: DataGridColumnDef<TData>,
) => grid.isEditingCell({ rowId: entry.rowId, columnId: column.id })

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
    v-bind="
      mountedRows && mergeProps(viewportAttrs ?? {}, mountedRows.viewportProps)
    "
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
              :render="renderHeader(column)"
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
            :key="'size' in entry ? `space:${entry.key}` : entry.rowId"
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
                  v-if="isEditing(entry, column)"
                  v-bind="grid.getEditorProps()"
                />
                <CellContent
                  v-else
                  :render="renderCell(entry, column)"
                  @vue:updated="grid.settleControl"
                />
                <template v-if="errorFor(entry, column)">{{ ' ' }}</template>
                <span
                  v-if="errorFor(entry, column)"
                  :id="
                    grid.getCellErrorId({
                      rowId: entry.rowId,
                      columnId: column.id,
                    })
                  "
                  data-part="cell-error"
                >
                  {{ errorFor(entry, column) }}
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
    </table>
  </component>
  <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">
    {{ grid.statusMessage.value }}
  </GhostVisuallyHidden>
</template>
