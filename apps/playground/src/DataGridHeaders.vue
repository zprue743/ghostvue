<script setup lang="ts">
import { computed, h, ref } from 'vue'

import {
  filterDataTableRows,
  mapDataTableRows,
  sortDataTableRows,
} from '@ghostvue/core/table'
import {
  GhostDataGrid,
  GhostDataTable,
  GhostDataTableTable,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataGridHeaderCellContext,
} from '@ghostvue/vue'

/*
 * A grid whose headers sort and filter, beside a data table of the same rows.
 * The codes mix numbers and text, so a test can compare the two orders.
 */

interface Task {
  id: string
  title: string
  code: number | string
  owner: string
}

const tasks = ref<Task[]>([
  { id: 'design', title: 'Design', code: 10, owner: 'Ada' },
  { id: 'build', title: 'Build', code: 'b7', owner: 'Grace' },
  { id: 'test', title: 'Test', code: 2, owner: 'Ada' },
  { id: 'ship', title: 'Ship', code: '10', owner: 'Linus' },
  { id: 'plan', title: 'Plan', code: 'a1', owner: 'Grace' },
])
const sorting = ref<{ id: string; desc: boolean } | null>(null)
const owner = ref('')
const requests = ref(0)

const { compare } = new Intl.Collator()
const getRowId = (task: Task) => task.id

function toggleSort(id: string) {
  const isAscending = sorting.value?.id === id && !sorting.value.desc
  sorting.value = { id, desc: isAscending }
}

const sortOf = (id: string) =>
  sorting.value?.id === id ? (sorting.value.desc ? 'desc' : 'asc') : 'none'

const sortButton = ({
  column,
  label,
  controlTabindex,
}: DataGridHeaderCellContext<Task>) =>
  h(
    'button',
    {
      type: 'button',
      tabindex: controlTabindex,
      onClick: () => {
        toggleSort(column.id)
      },
    },
    `Sort by ${label}`,
  )

const ownerFilter = ({ controlTabindex }: DataGridHeaderCellContext<Task>) =>
  h(GhostPopover, null, () => [
    h(GhostPopoverTrigger, { tabindex: controlTabindex }, () => 'Filter Owner'),
    h(
      GhostPopoverContent,
      { class: 'surface', 'aria-label': 'Filter Owner' },
      () =>
        h('input', {
          type: 'text',
          'aria-label': 'Owner contains',
          value: owner.value,
          onInput: (event: Event) => {
            const { target } = event
            if (target instanceof HTMLInputElement) owner.value = target.value
          },
        }),
    ),
  ])

const columns = computed<DataGridColumnDef<Task>[]>(() => [
  {
    id: 'title',
    header: 'Task',
    accessorKey: 'title',
    rowHeader: true,
    editable: true,
  },
  {
    id: 'code',
    header: 'Code',
    accessorKey: 'code',
    sort: sortOf('code'),
    headerCell: sortButton,
  },
  {
    id: 'owner',
    header: 'Owner',
    accessorKey: 'owner',
    sort: sortOf('owner'),
    headerCell: (context) => [sortButton(context), ' ', ownerFilter(context)],
  },
  { id: 'id', header: 'ID', accessorKey: 'id' },
])

const shown = computed(() => {
  const rows = filterDataTableRows(
    mapDataTableRows(tasks.value, getRowId),
    columns.value,
    {
      columnFilters: [{ id: 'owner', value: owner.value }],
      globalFilter: null,
    },
  )
  return sortDataTableRows(
    rows,
    columns.value,
    sorting.value ? [sorting.value] : [],
    compare,
  ).map(({ row }) => row)
})

function onEditRequest({ rowId, draftText }: DataGridEditRequest) {
  requests.value += 1
  tasks.value = tasks.value.map((task) =>
    task.id === rowId ? { ...task, title: draftText } : task,
  )
}

const tableColumns = [
  { id: 'title', header: 'Task', accessorKey: 'title' as const },
  { id: 'code', header: 'Code', accessorKey: 'code' as const },
]

/** Enough rows and columns to scroll in both directions. */
const many = Array.from({ length: 40 }, (_, index) => ({
  id: String(index),
  title: `Task ${String(index)}`,
  code: index,
  owner: 'Ada',
}))
const wideColumns = Array.from(
  { length: 12 },
  (_, index): DataGridColumnDef<Task> => ({
    id: `c${String(index)}`,
    header: `Column ${String(index)}`,
    accessorKey: index === 0 ? 'title' : 'owner',
    rowHeader: index === 0,
    headerCell: ({ label, controlTabindex }) =>
      h(
        'button',
        { type: 'button', tabindex: controlTabindex },
        `Use ${label}`,
      ),
  }),
)
</script>

<template>
  <h1>Data grid headers fixture</h1>
  <button type="button">Before grid</button>
  <GhostDataGrid
    aria-label="Tasks"
    :data="shown"
    :columns="columns"
    :get-row-id="getRowId"
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks.</template>
  </GhostDataGrid>
  <button type="button">After grid</button>
  <output aria-label="Edit requests">{{ requests }}</output>

  <GhostDataTable
    :data="tasks"
    :columns="tableColumns"
    :get-row-id="getRowId"
    aria-label="Reference tasks"
  >
    <GhostDataTableTable :columns="tableColumns" />
  </GhostDataTable>

  <div class="scroller" role="region" aria-label="Scrolled tasks" tabindex="0">
    <GhostDataGrid
      aria-label="Many tasks"
      :data="many"
      :columns="wideColumns"
      :get-row-id="getRowId"
    />
  </div>
</template>

<style>
[data-part='cell'] {
  padding: 4px;
}

/* So that no column moves under the pointer when the editor closes. */
[data-part='editor'] {
  inline-size: 0;
  min-inline-size: 100%;
}

:focus-visible {
  outline: 2px solid currentColor;
}

.surface {
  background: white;
  border: 1px solid #888;
  padding: 8px;
}

/* The sticky header of the guide. */
.scroller {
  block-size: 220px;
  inline-size: 480px;
  overflow: auto;
}

/* On the cells and not on the scroller, whose padding would cover the header. */
.scroller [data-part='cell'],
.scroller [data-part='cell'] * {
  scroll-margin-block-start: 3rem;
}

.scroller [data-part='columnheader'] {
  background: white;
  block-size: 3rem;
  box-sizing: border-box;
  inset-block-start: 0;
  min-inline-size: 140px;
  position: sticky;
  z-index: 2;
}
</style>
