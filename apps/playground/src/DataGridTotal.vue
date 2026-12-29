<script setup lang="ts">
import { computed, h, shallowRef, useTemplateRef, type VNode } from 'vue'

import {
  GhostDataGrid,
  useGhostDataGridRanges,
  useGhostDataGridRowWindow,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataGridRangeEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

/*
 * Browser fixture for the total row of a data grid
 * (tests/e2e/data-grid-total.spec.ts). The query picks the variant:
 *
 * - `count`: number of rows, 40 when absent.
 * - `window`: only the rows in view are mounted.
 * - `sticky`: every row is mounted, and the guide's CSS makes header and total stick.
 * - `pins`: a pinned column on each side.
 * - `headers`: the arrow keys reach the headers.
 * - `ranges`: cells can be selected.
 * - `rtl` and `dark`.
 *
 * `window.gridTotal` changes the page without a click, which would move focus.
 */
const query = new URLSearchParams(location.search)
const has = (name: string): boolean => query.has(name)

interface Task {
  readonly id: string
  readonly task: string
  readonly owner: string
  readonly estimate: number
  readonly isDone: boolean
  readonly spent: number
}

const createTask = (number: number): Task => ({
  id: String(number),
  task: `Task ${String(number)}`,
  owner: number % 2 ? 'Ada' : 'Grace',
  estimate: number % 10,
  isDone: false,
  spent: 1,
})
const tasks = shallowRef<readonly Task[]>(
  Array.from({ length: Number(query.get('count') ?? 40) }, (_, index) =>
    createTask(index + 1),
  ),
)

// In the template it would be a new function, and so new rows, at each render.
const getRowId = (task: Task): string => task.id

let calls = 0
const headerCell = has('headers')
  ? { headerCell: ({ label }: { label: string }) => label }
  : {}
const allColumns: readonly DataGridColumnDef<Task>[] = [
  {
    id: 'task',
    header: 'Task',
    accessorKey: 'task',
    rowHeader: true,
    footerCell: () => 'Total',
  },
  { id: 'owner', header: 'Owner', accessorKey: 'owner', editable: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    align: 'end',
    editable: true,
    footerCell: ({ rows }): VNode => {
      calls += 1
      const sum = rows.reduce((total, { row }) => total + row.estimate, 0)
      return h('strong', `${String(sum)} days`)
    },
  },
  {
    id: 'done',
    header: 'Done',
    controls: true,
    cell: ({ row, controlTabindex }): VNode =>
      h('input', {
        type: 'checkbox',
        checked: row.isDone,
        tabindex: controlTabindex,
        'aria-label': `Done: ${row.task}`,
      }),
  },
  {
    id: 'spent',
    header: 'Spent',
    accessorKey: 'spent',
    align: 'end',
    editable: true,
    footerCell: ({ rows }) =>
      rows.reduce((total, { row }) => total + row.spent, 0),
  },
]
const hiddenIds = shallowRef<readonly string[]>([])
const hasTotal = shallowRef(true)
const columns = computed(() =>
  allColumns
    .filter(({ id }) => !hiddenIds.value.includes(id))
    .map((column) => {
      const next = { ...column, ...headerCell }
      if (!hasTotal.value) delete next.footerCell
      return next
    }),
)
const columnWidths = shallowRef({
  task: 140,
  owner: 160,
  estimate: 160,
  done: 100,
  spent: 140,
})

const errors = shallowRef<readonly DataGridCellError[]>([])
/** Takes whole numbers, and refuses everything else. */
function onEditRequest({ rowId, columnId, draftText }: DataGridEditRequest) {
  if (columnId !== 'owner' && !/^\d+$/.test(draftText)) {
    errors.value = [
      { rowId, columnId, draftText, message: 'Enter a whole number.' },
    ]
    return
  }
  errors.value = []
  tasks.value = tasks.value.map((task) =>
    task.id === rowId
      ? {
          ...task,
          [columnId]: columnId === 'owner' ? draftText : Number(draftText),
        }
      : task,
  )
}

const requests: DataGridRangeEditRequest[] = []
const rejections: string[] = []
const ranges = useGhostDataGridRanges({
  onEditRequest(request) {
    requests.push(request)
  },
  onReject(message) {
    rejections.push(message)
  },
})
const rowWindow = has('window')
  ? useGhostDataGridRowWindow({ rowHeight: 40 })
  : undefined
const viewport = { class: 'scroller' }

const grid = useTemplateRef<GhostDataGridExposed>('grid')

Object.assign(window, {
  gridTotal: {
    /** How often the estimates were added up since the last call. */
    takeCalls: () => {
      const taken = calls
      calls = 0
      return taken
    },
    setTasks: (numbers: readonly number[]) => {
      tasks.value = numbers.map((number) => createTask(number))
    },
    hideColumn: (id: string) => {
      hiddenIds.value = [...hiddenIds.value, id]
    },
    removeTotal: () => {
      hasTotal.value = false
    },
    setWidth: (width: number) => {
      columnWidths.value = { ...columnWidths.value, estimate: width }
    },
    setError: (rowId: string) => {
      errors.value = [{ rowId, columnId: 'estimate', message: 'Not saved.' }]
    },
    focusCell: (rowId: string, columnId: string) =>
      grid.value?.focusCell({ rowId, columnId }),
    scrollToRow: (rowId: string, align: 'nearest' | 'end') =>
      rowWindow?.scrollToRow(rowId, { align }),
    requests: () => requests.length,
    rejections: () => [...rejections],
    range: () => ranges.range.value?.rowIds.map(String),
    text: ranges.getText,
    paste: ranges.pasteText,
  },
})
</script>

<template>
  <div
    class="ghost-theme total-page"
    :class="{ sticky: has('sticky') || has('window'), whole: !has('window') }"
    :dir="has('rtl') ? 'rtl' : 'ltr'"
    :data-ghost-mode="has('dark') ? 'dark' : undefined"
  >
    <h1>Data grid total row fixture</h1>
    <button type="button">Before grid</button>
    <!-- Firefox makes every element that scrolls a Tab stop. -->
    <div :class="has('sticky') ? 'scroller' : undefined" tabindex="-1">
      <GhostDataGrid
        ref="grid"
        aria-label="Tasks"
        :data="tasks"
        :columns="columns"
        :get-row-id="getRowId"
        :cell-errors="errors"
        :column-widths="columnWidths"
        :pinned-columns="has('pins') ? { task: 'start', spent: 'end' } : {}"
        :ranges="has('ranges') ? ranges : undefined"
        :row-window="rowWindow"
        :viewport-attrs="viewport"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks.</template>
      </GhostDataGrid>
    </div>
    <button type="button">After grid</button>
    <textarea aria-label="Elsewhere" />
  </div>
</template>

<style>
.total-page .scroller {
  block-size: 330px;
  inline-size: 640px;
  overflow: auto;
}

.total-page [data-part='cell'] {
  block-size: 40px;
  box-sizing: border-box;
  padding-block: 0;
}

.total-page.sticky [data-part='columnheader'] {
  background: var(--ghost-surface-bg);
  block-size: 44px;
  box-sizing: border-box;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.total-page.sticky [data-part='columnheader'][data-pinned] {
  z-index: 3;
}

/* From the guide. A grid with a row window does this itself. */
.total-page.sticky.whole [data-part='footer-cell'] {
  inset-block-end: 0;
  position: sticky;
}

.total-page.sticky.whole :is([data-part='cell'], [data-part='cell'] *) {
  scroll-margin-block: 44px 50px;
}
</style>
