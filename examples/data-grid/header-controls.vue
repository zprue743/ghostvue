<script setup lang="ts">
import { computed, h, ref } from 'vue'

import {
  filterDataTableRows,
  mapDataTableRows,
  sortDataTableRows,
} from '@ghostvue/core/table'
import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostDataTableColumnResizer,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
} from '@ghostvue/themes'
import {
  GhostDataGrid,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataGridHeaderCellContext,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css'

interface Task {
  id: string
  title: string
  owner: string
  status: string
  /** Days. */
  estimate: number
  next: string
}

type HeaderContext = DataGridHeaderCellContext<Task>

const tasks = ref<Task[]>([
  {
    id: 'notes',
    title: 'Release notes',
    owner: 'Ana',
    status: 'In progress',
    estimate: 2,
    next: 'Send the draft to Ben',
  },
  {
    id: 'audit',
    title: 'Security audit',
    owner: 'Ben',
    status: 'Not started',
    estimate: 10,
    next: 'Book the review',
  },
  {
    id: 'docs',
    title: 'Update docs',
    owner: 'Cy',
    status: 'In progress',
    estimate: 4,
    next: 'Check the examples',
  },
  {
    id: 'demo',
    title: 'Record demo',
    owner: 'Ana',
    status: 'Blocked',
    estimate: 3,
    next: 'Wait for the final build',
  },
])
const allOwners = [...new Set(tasks.value.map((task) => task.owner))]

// The app owns the order and the filter. The grid shows `data` as it is.
const estimateSort = ref<'asc' | 'desc' | 'none'>('none')
const owners = ref<string[]>([])

function toggleSort() {
  estimateSort.value = estimateSort.value === 'asc' ? 'desc' : 'asc'
}

// The app owns the widths too. Save them on the handle's `resizeEnd`.
const widths = ref<Record<string, number>>({
  title: 200,
  owner: 180,
  status: 150,
  estimate: 150,
  next: 240,
})
const isTaskPinned = ref(true)

/** The way to change a width without dragging and without a keyboard. */
function resizeTask(change: number) {
  const width = (widths.value['title'] ?? 200) + change
  widths.value = {
    ...widths.value,
    title: Math.min(320, Math.max(120, width)),
  }
}

const taskHeader = ({ column, label, controlTabindex }: HeaderContext) => [
  label,
  h(GhostDataTableColumnResizer, {
    columnId: column.id,
    label: `Width of ${label}`,
    min: 120,
    max: 320,
    tabindex: controlTabindex,
    widths: widths.value,
    'onUpdate:widths': (next: Record<string, number>) => {
      widths.value = next
    },
  }),
]

// Every control in a header gets `tabindex: controlTabindex`. The grid stays
// one Tab stop, and Enter moves from the header to its controls.
const sortButton = ({ label, controlTabindex }: HeaderContext) =>
  h(
    GhostButton,
    {
      class: 'sort-button',
      size: 'sm',
      variant: 'ghost',
      tone: 'neutral',
      tabindex: controlTabindex,
      'aria-label': `Sort by ${label}`,
      onClick: toggleSort,
    },
    () => [
      label,
      h('span', { class: 'sort-mark', 'aria-hidden': 'true' }, [
        { asc: '↑', desc: '↓', none: '↕' }[estimateSort.value],
      ]),
    ],
  )

const ownerFilter = ({ label, controlTabindex }: HeaderContext) =>
  h('div', { class: 'owner-header' }, [
    label,
    h(GhostPopover, null, () => [
      h(
        GhostPopoverTrigger,
        {
          as: GhostButton,
          size: 'sm',
          variant: owners.value.length > 0 ? 'soft' : 'ghost',
          tone: owners.value.length > 0 ? 'accent' : 'neutral',
          tabindex: controlTabindex,
          // The name says what is picked, so the filter shows without color.
          'aria-label': [`Filter ${label}`, ...owners.value].join(', '),
        },
        () => 'Filter',
      ),
      h(
        GhostPopoverContent,
        { 'aria-label': `Filter ${label}`, placement: 'bottom-start' },
        () =>
          h(
            GhostCheckboxGroup,
            {
              modelValue: owners.value,
              'onUpdate:modelValue': (picked: string[]) => {
                owners.value = picked
              },
            },
            () => [
              h('legend', label),
              ...allOwners.map((owner) =>
                h('label', { key: owner, class: 'owner-choice' }, [
                  h(GhostCheckbox, { value: owner }),
                  owner,
                ]),
              ),
            ],
          ),
      ),
    ]),
  ])

const columns = computed<DataGridColumnDef<Task>[]>(() => [
  {
    id: 'title',
    header: 'Task',
    accessorKey: 'title',
    rowHeader: true,
    headerCell: taskHeader,
  },
  {
    id: 'owner',
    header: 'Owner',
    accessorKey: 'owner',
    headerCell: ownerFilter,
  },
  { id: 'status', header: 'Status', accessorKey: 'status' },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    align: 'end',
    editable: true,
    editorInputMode: 'numeric',
    sort: estimateSort.value,
    headerCell: sortButton,
  },
  { id: 'next', header: 'Next step', accessorKey: 'next' },
])

// The functions behind the data table, so both put values in the same order.
const { compare } = new Intl.Collator('en-US')
const shown = computed(() => {
  const rows = filterDataTableRows(
    mapDataTableRows(tasks.value, (task) => task.id),
    [
      {
        id: 'owner',
        filterFn: (task) => owners.value.includes(task.owner),
      },
    ],
    {
      globalFilter: null,
      columnFilters:
        owners.value.length > 0 ? [{ id: 'owner', value: owners.value }] : [],
    },
  )
  const sorting =
    estimateSort.value === 'none'
      ? []
      : [{ id: 'estimate', desc: estimateSort.value === 'desc' }]
  return sortDataTableRows(rows, columns.value, sorting, compare).map(
    ({ row }) => row,
  )
})

// A saved estimate moves its row at once, and focus follows it.
function onEditRequest({ rowId, draftText }: DataGridEditRequest) {
  const estimate = Number(draftText.trim())
  if (!Number.isInteger(estimate) || estimate < 1) return
  tasks.value = tasks.value.map((task) =>
    task.id === rowId ? { ...task, estimate } : task,
  )
}
</script>

<template>
  <div class="release ghost-themed-scope">
    <p id="release-keys">
      Press the up arrow in the first row to reach the headers, and Enter to use
      their controls.
    </p>
    <div class="layout" role="group" aria-label="Task column">
      <GhostButton size="sm" variant="outline" @click="resizeTask(-40)">
        Make Task narrower
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="resizeTask(40)">
        Make Task wider
      </GhostButton>
      <label>
        <GhostCheckbox v-model="isTaskPinned" />
        Keep Task in view
      </label>
    </div>
    <div
      class="ghost-table-scroll-container"
      role="region"
      aria-label="Release tasks, scrollable"
      tabindex="0"
    >
      <GhostDataGrid
        aria-label="Release tasks"
        aria-describedby="release-keys"
        :data="shown"
        :columns="columns"
        :get-row-id="(task) => task.id"
        :column-widths="widths"
        :pinned-columns="isTaskPinned ? { title: 'start' } : {}"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks for these owners.</template>
      </GhostDataGrid>
    </div>
    <p role="status">{{ shown.length }} of {{ tasks.length }} tasks</p>
  </div>
</template>

<style scoped>
.layout,
.layout label {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.layout {
  /* The checkbox's target is wider than its box, so it needs room. */
  column-gap: 1rem;
  margin-block-end: 1rem;
}

.release :deep(.owner-header) {
  align-items: center;
  display: flex;
  gap: 0.25rem;
}

/* Pinned cells have this background, so the others take it too. */
.release .ghost-table-scroll-container {
  background: var(--ghost-surface-bg);
}

/* The label and its mark end on the same edge as the numbers. */
.release :deep(.sort-button) {
  margin-inline-end: calc(-1 * var(--ghost-control-size-sm-padding-inline));
}

.release :deep(.sort-mark) {
  margin-inline-start: 0.25rem;
}

.release :deep([data-column-id='estimate']) {
  font-variant-numeric: tabular-nums;
}

/* The popover opens in <body>, outside this component's root. */
:global(.owner-choice) {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}
</style>
