<script
  setup
  lang="ts"
  generic="
    TColumns extends readonly DataTableTableColumnRef[] =
      readonly DataTableColumnDef<unknown>[],
    THeader extends TColumns[number]['id'] = never
  "
>
import {
  computed,
  inject,
  useAttrs,
  useSlots,
  useTemplateRef,
  type VNodeChild,
} from 'vue'

import GhostTable from './GhostTable.vue'
import GhostTableBody from './GhostTableBody.vue'
import GhostTableCell from './GhostTableCell.vue'
import GhostTableHead from './GhostTableHead.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useDataTableColumnSizing } from './data-table-column-sizing'
import {
  DataTableCellContent as CellContent,
  DataTableFoot as TotalRow,
  DataTableHeaderContent as HeaderContent,
  createDataTableSortActivation,
  renderDataTable,
  renderDataTableCell,
  renderDataTableHeaders,
  type DataTableRenderedCell,
} from './data-table-render'
import { defaultSelectionAnnouncementLabel } from './data-table-query-selection'
import {
  defaultSortAnnouncementLabel,
  defaultSortDescriptionLabel,
} from './data-table-sort-labels'
import type { DataTableColumnDef } from './ghost-data-table'
import {
  ghostDataTableContextKey,
  type DataTableTableColumnRef,
  type GhostDataTableTableProps,
  type GhostDataTableTableSlots,
} from './ghost-data-table-table'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostTableExposed } from './ghost-table'
import { useGhostId } from './use-ghost-id'

/*
 * Default renderer for example (a): maps the parent GhostDataTable's headers
 * and rows onto native GhostTable parts. It reads the root's slot bindings,
 * so headers, `aria-sort`, sort buttons, and row data attributes follow the
 * same contract as a manual composition. Attributes such as `class`, `style`,
 * or `aria-label` are forwarded to GhostTable.
 *
 * A sortable header renders a native sort button named by its visible text;
 * `aria-sort` stays on the `<th>` (getHeaderCellProps), never the button.
 * The rendering model is shared with GhostDataTablePreset
 * (`data-table-render.ts`).
 *
 * With `enableMultiSort` on the root, the rank descriptions and the polite
 * live region render after the table, never inside it: text in a `<th>`
 * would join the header name and be re-read for every cell in the column.
 * The rank badge inside each button is `aria-hidden` for the same reason.
 *
 * With `enableQuerySelection` on the root, a polite selection live region
 * renders after the table for the same reason. It is mounted from the start
 * (an inserted live region is often not announced) and is empty until a
 * selection action.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostDataTableTableProps<TColumns, THeader> &
      /* @vue-ignore */ GhostHostAttributes<'table'>
  >(),
  {
    sortDescriptionLabel: defaultSortDescriptionLabel,
    sortAnnouncementLabel: defaultSortAnnouncementLabel,
    selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
  },
)

defineSlots<GhostDataTableTableSlots<TColumns, NoInfer<THeader>>>()

// Runtime lookup by column id (see renderCell); `defineSlots` carries the types.
const slots = useSlots()
const attrs = useAttrs()

const context = inject(ghostDataTableContextKey, null)
if (!context) {
  throw new Error('GhostDataTableTable must be used inside GhostDataTable')
}
const table = context

// useId-based, so description ids match across SSR and hydration.
const baseId = useGhostId('ghost-data-table-table')

const rendered = computed(() => {
  const ids = props.columns?.map((column) => column.id)
  const sort = table.enableMultiSort()
    ? {
        baseId: baseId.value,
        total: table.sortCount(),
        describe: props.sortDescriptionLabel,
      }
    : undefined
  return table.withBindings((bindings, matchingRows) =>
    renderDataTable(bindings, ids, () => ({}), sort, 'items', matchingRows),
  )
})

const tableRef = useTemplateRef<GhostTableExposed>('tableRef')
const sizing = useDataTableColumnSizing(props, tableRef, () =>
  rendered.value.headers.map((header) => header.id),
)

const sortDescriptions = computed(() =>
  rendered.value.headers.flatMap((header) =>
    header.sortDescription ? [header.sortDescription] : [],
  ),
)

const sortAnnouncement = computed(() => {
  const entries = table.sortAnnouncementEntries()
  return entries ? props.sortAnnouncementLabel(entries) : ''
})

const selectionAnnouncement = computed(() => {
  const context = table.selectionAnnouncementContext()
  return context ? props.selectionAnnouncementLabel(context) : ''
})

const tableProps = computed(() => ({
  ...rendered.value.tableRootProps,
  ...attrs,
  ...(props.scrollLabel === undefined
    ? {}
    : { scrollLabel: props.scrollLabel }),
  ...(sizing.value ? { style: [attrs.style, sizing.value.tableStyle] } : {}),
}))

const sortActivation = createDataTableSortActivation()

function renderCell(cell: DataTableRenderedCell): VNodeChild {
  // With header controls, the name belongs to the header on this table.
  return cell.columnId === 'headerControl' && props.headerControls?.length
    ? cell.render()
    : renderDataTableCell(slots, cell)
}
</script>

<template>
  <GhostTable
    ref="tableRef"
    v-bind="tableProps"
    :contain-horizontal="containHorizontal"
  >
    <colgroup v-if="sizing">
      <col
        v-for="(size, index) in sizing.cols"
        :key="index"
        :style="{ width: size }"
      />
    </colgroup>
    <GhostTableHead>
      <GhostTableRow v-bind="rendered.headerRowProps">
        <GhostTableHeaderCell
          v-for="{ header, control, cellProps } in renderDataTableHeaders(
            rendered.headers,
            slots,
            headerControls,
            table.disabled(),
            sizing,
          )"
          :key="header.id"
          v-bind="cellProps"
          :data-column-id="header.id"
        >
          <HeaderContent
            :header="header"
            :activation="sortActivation"
            :control="control"
          />
        </GhostTableHeaderCell>
      </GhostTableRow>
    </GhostTableHead>
    <GhostTableBody>
      <template v-for="item in rendered.items" :key="item.key">
        <GhostTableRow v-if="item.type === 'spacer'" v-bind="item.spacerProps">
          <GhostTableCell :colspan="rendered.headers.length" />
        </GhostTableRow>
        <GhostTableRow v-else v-bind="item.rowProps">
          <component
            :is="cell.isRowHeader ? GhostTableHeaderCell : GhostTableCell"
            v-for="cell in item.cells"
            :key="cell.columnId"
            v-bind="sizing?.cells.get(cell.columnId)"
            :scope="cell.isRowHeader ? 'row' : undefined"
          >
            <CellContent :render="() => renderCell(cell)" />
          </component>
        </GhostTableRow>
      </template>
    </GhostTableBody>
    <TotalRow v-if="rendered.foot" :foot="rendered.foot" :sizing="sizing" />
  </GhostTable>
  <template v-if="table.enableMultiSort()">
    <GhostVisuallyHidden data-part="sort-descriptions">
      <span
        v-for="description in sortDescriptions"
        :id="description.id"
        :key="description.id"
        >{{ description.text }}</span
      >
    </GhostVisuallyHidden>
    <GhostVisuallyHidden
      data-part="sort-status"
      aria-live="polite"
      aria-atomic="true"
      >{{ sortAnnouncement }}</GhostVisuallyHidden
    >
  </template>
  <GhostVisuallyHidden
    v-if="table.querySelectionEnabled()"
    data-part="selection-status"
    aria-live="polite"
    aria-atomic="true"
    >{{ selectionAnnouncement }}</GhostVisuallyHidden
  >
</template>
