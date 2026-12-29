<script setup lang="ts">
import { h, nextTick, ref, shallowRef } from 'vue'

import {
  GhostDataGrid,
  GhostDataTableColumnResizer,
  useGhostDataTableColumnLayout,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataTableColumnLayout,
} from '@ghostvue/vue'

/*
 * Column widths and pins of a data grid. `?headless` drops the theme and uses
 * the CSS from the guide, `?rtl` is right to left, and `?sticky` lets the box
 * scroll both ways below a sticky header.
 */
const query = new URLSearchParams(window.location.search)
const has = (name: string): boolean => query.has(name)

interface Task {
  id: string
  title: string
  owner: string
  estimate: number
  notes: string
}

const tasks = ref<Task[]>(
  Array.from({ length: 12 }, (_, index) => ({
    id: String(index + 1),
    title: `Task ${String(index + 1)}`,
    owner: index % 2 ? 'Ada' : 'Grace',
    estimate: index + 1,
    notes: 'Check the numbers with the team',
  })),
)

const frozen = ref(false)
const log: string[] = []
const saved = shallowRef<DataTableColumnLayout>({ order: [], hidden: [] })

/** A header with its label and a handle. */
const resizable: Pick<DataGridColumnDef<Task>, 'headerCell'> = {
  headerCell: ({ column, label, controlTabindex }) => [
    label,
    h(GhostDataTableColumnResizer, {
      columnId: column.id,
      label: `Width of ${label}`,
      tabindex: controlTabindex,
      widths: layout.value.widths,
      disabled: frozen.value,
      'onUpdate:widths': (widths: Record<string, number>) => {
        log.push('widths')
        setColumnWidths(widths)
      },
      onResizeEnd: (event: unknown) => log.push(`end ${JSON.stringify(event)}`),
    }),
  ],
}

const columns: DataGridColumnDef<Task>[] = [
  {
    id: 'title',
    header: 'Task',
    accessorKey: 'title',
    rowHeader: true,
    ...resizable,
  },
  {
    id: 'owner',
    header: 'Owner',
    accessorKey: 'owner',
    editable: true,
    ...resizable,
  },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    align: 'end',
    editable: true,
  },
  { id: 'notes', header: 'Notes', accessorKey: 'notes' },
  {
    id: 'actions',
    header: 'Actions',
    controls: true,
    cell: ({ row, controlTabindex }) =>
      ['Copy', 'Archive'].map((action) =>
        h(
          'button',
          {
            type: 'button',
            tabindex: controlTabindex,
            'aria-label': `${action} ${row.title}`,
          },
          action,
        ),
      ),
  },
  { id: 'total', header: 'Total', accessorKey: 'estimate', ...resizable },
]

const {
  layout,
  visibleColumns,
  setColumnWidths,
  setColumnPinned,
  moveColumn,
  resetLayout,
} = useGhostDataTableColumnLayout({
  columns,
  layout: saved,
  onLayoutChange: (next) => (saved.value = next),
})

function onEditRequest({ rowId, columnId, draftText }: DataGridEditRequest) {
  log.push(`edit ${String(rowId)} ${columnId} ${draftText}`)
  tasks.value = tasks.value.map((task) =>
    task.id === rowId ? { ...task, [columnId]: draftText } : task,
  )
}

const after =
  <Args extends unknown[]>(change: (...args: Args) => unknown) =>
  async (...args: Args) => {
    change(...args)
    await nextTick()
  }

Object.assign(window, {
  gridWidths: {
    log,
    widths: after(setColumnWidths),
    pin: after(setColumnPinned),
    move: after(moveColumn),
    reset: after(resetLayout),
    disable: after((value: boolean) => (frozen.value = value)),
  },
})
</script>

<template>
  <div
    :class="[has('headless') ? 'plain' : 'ghost-theme']"
    :dir="has('rtl') ? 'rtl' : 'ltr'"
  >
    <h1>Data grid widths fixture</h1>
    <button type="button">Before grid</button>
    <div
      :class="['scroller', { sticky: has('sticky') }]"
      role="region"
      aria-label="Tasks, scrollable"
      tabindex="0"
    >
      <GhostDataGrid
        aria-label="Tasks"
        class="tasks"
        :data="tasks"
        :columns="visibleColumns"
        :get-row-id="(task) => task.id"
        :column-widths="layout.widths"
        :pinned-columns="layout.pinned"
        @edit-request="onEditRequest"
      />
    </div>
    <button type="button">After grid</button>
  </div>
</template>

<style>
.scroller {
  max-inline-size: 700px;
  overflow: auto;
}

/* The sticky header of the guide. */
.scroller.sticky {
  block-size: 240px;
}

.scroller.sticky [data-part='cell'],
.scroller.sticky [data-part='cell'] * {
  scroll-margin-block-start: 3rem;
}

.scroller.sticky [data-part='columnheader'] {
  background: Canvas;
  block-size: 3rem;
  box-sizing: border-box;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.scroller.sticky [data-part='columnheader'][data-pinned] {
  z-index: 3;
}

/* The guide's CSS for a grid without a theme ("Resize and pin columns"). */
.plain .tasks {
  border-collapse: separate;
  border-spacing: 0;
}

.plain .tasks [data-pinned] {
  background: Canvas;
  z-index: 1;
}

.plain .tasks [data-part='columnheader'] {
  padding-inline-end: 24px;
  position: relative;
}

.plain .tasks [data-part='editor'] {
  inline-size: 0;
  min-inline-size: 100%;
}

.plain .ghost-data-table-column-resizer {
  background: linear-gradient(ButtonBorder, ButtonBorder) center / 1px 100%
    no-repeat;
  cursor: col-resize;
  inline-size: 24px;
  inset-block: 0;
  inset-inline-end: 0;
  position: absolute;
}

.plain [data-pinned='end'] .ghost-data-table-column-resizer {
  inset-inline: 0 auto;
}
</style>
