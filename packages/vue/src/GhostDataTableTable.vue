<script
  setup
  lang="ts"
  generic="
    TColumns extends readonly DataTableTableColumnRef[] =
      readonly DataTableColumnDef<unknown>[]
  "
>
import { computed, inject, useAttrs, useSlots, type VNodeChild } from 'vue'

import GhostTable from './GhostTable.vue'
import GhostTableBody from './GhostTableBody.vue'
import GhostTableCell from './GhostTableCell.vue'
import GhostTableHead from './GhostTableHead.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import {
  DataTableCellContent as CellContent,
  createDataTableSortActivation,
  renderDataTable,
  renderDataTableCell,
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
    GhostDataTableTableProps<TColumns> &
      /* @vue-ignore */ GhostHostAttributes<'table'>
  >(),
  {
    sortDescriptionLabel: defaultSortDescriptionLabel,
    sortAnnouncementLabel: defaultSortAnnouncementLabel,
    selectionAnnouncementLabel: defaultSelectionAnnouncementLabel,
  },
)

defineSlots<GhostDataTableTableSlots<TColumns>>()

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
  return table.withBindings((bindings) =>
    renderDataTable(bindings, ids, () => ({}), sort, 'items'),
  )
})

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
}))

const sortActivation = createDataTableSortActivation()

function renderCell(cell: DataTableRenderedCell): VNodeChild {
  return renderDataTableCell(slots, cell)
}
</script>

<template>
  <GhostTable v-bind="tableProps" :contain-horizontal="containHorizontal">
    <GhostTableHead>
      <GhostTableRow v-bind="rendered.headerRowProps">
        <GhostTableHeaderCell
          v-for="header in rendered.headers"
          :key="header.id"
          v-bind="header.headerCellProps"
          :data-column-id="header.id"
        >
          <button
            v-if="header.canSort"
            data-part="sort-button"
            v-bind="header.sortButtonProps"
            @click="sortActivation.click(header, $event)"
            @keydown="sortActivation.keydown(header.id, $event)"
            @blur="sortActivation.blur(header.id)"
          >
            {{ header.label
            }}<span
              v-if="header.sortPriorityBadge"
              aria-hidden="true"
              data-part="sort-priority"
              >{{ header.sortPriorityBadge }}</span
            >
          </button>
          <template v-else>{{ header.label }}</template>
        </GhostTableHeaderCell>
      </GhostTableRow>
    </GhostTableHead>
    <GhostTableBody>
      <template v-for="item in rendered.items" :key="item.key">
        <GhostTableRow v-if="item.type === 'spacer'" v-bind="item.spacerProps">
          <GhostTableCell :colspan="rendered.headers.length" />
        </GhostTableRow>
        <GhostTableRow v-else v-bind="item.rowProps">
          <GhostTableCell v-for="cell in item.cells" :key="cell.columnId">
            <CellContent :render="() => renderCell(cell)" />
          </GhostTableCell>
        </GhostTableRow>
      </template>
    </GhostTableBody>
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
