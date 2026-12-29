<script setup lang="ts">
import { h, nextTick, shallowRef, useTemplateRef, type VNode } from 'vue'

import {
  GhostDataGrid,
  useGhostDataGridRanges,
  useGhostDataGridRowWindow,
  type DataGridCellError,
  type DataGridCellKey,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataGridRange,
  type GhostDataGridExposed,
  type UseGhostDataGridRowWindowReturn,
} from '@ghostvue/vue'

/*
 * Browser fixture for a data grid with thousands of rows
 * (tests/e2e/data-grid-long.spec.ts). The query picks the variant:
 *
 * - `count`: number of rows, 10,000 when absent.
 * - `measured`: rows wrap, so their heights differ.
 * - `whole`: every row is mounted, for comparison.
 * - `flat`: nothing limits the height of the grid.
 * - `static`: the header scrolls away.
 * - `zoomed`: the page has a CSS zoom.
 * - `pins`: the first column is pinned and the grid scrolls sideways.
 * - `ranges`: cells can be selected.
 * - `sorted`: an edit sorts the rows by estimate at once.
 *
 * `window.longList` changes the data without a click, which would move focus.
 * tests/support/long-list-cases.ts describes it. `window.longGrid` does the same
 * for what only a grid has.
 */
const query = new URLSearchParams(location.search)
const isMeasured = query.has('measured')

interface Item {
  readonly id: string
  readonly owner: string
  readonly estimate: string
  readonly isDone: boolean
}

/** Every row follows from its ID. */
function createItem(id: string): Item {
  const number = Number(id.split('-').at(-1))
  return {
    id,
    owner: ['Ada', 'Grace', 'Linus'][number % 3] ?? '',
    estimate: String(number % 40),
    isDone: number % 4 === 0,
  }
}
const items = shallowRef<readonly Item[]>(
  Array.from({ length: Number(query.get('count') ?? 10_000) }, (_, at) =>
    createItem(`item-${String(at + 1)}`),
  ),
)

/** Between one and four lines in `measured`. */
function getTitle(id: string): string {
  const number = Number(id.split('-').at(-1))
  const words = isMeasured ? (number * 7) % 23 : 0
  return ['Task', id, ...Array<string>(words).fill('detail')].join(' ')
}

const isLocked = shallowRef(false)
const columns: readonly DataGridColumnDef<Item>[] = [
  {
    id: 'task',
    header: 'Task',
    rowHeader: true,
    accessorFn: ({ id }) => getTitle(id),
    // The shared cases find a row by its key.
    cell: ({ row, getValue }): VNode =>
      h(
        'span',
        {
          onVnodeMounted: ({ el }) => {
            ;(el as HTMLElement).closest('tr')?.setAttribute('data-key', row.id)
          },
        },
        String(getValue()),
      ),
  },
  { id: 'owner', header: 'Owner', accessorKey: 'owner', editable: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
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
        disabled: isLocked.value,
        'aria-label': `Done: ${row.id}`,
      }),
  },
]

const errors = shallowRef<readonly DataGridCellError[]>([])
const log = shallowRef<readonly string[]>([])
function onEditRequest({ rowId, columnId, draftText }: DataGridEditRequest) {
  log.value = [...log.value, `${String(rowId)} ${columnId} ${draftText}`]
  items.value = items.value.map((item) =>
    item.id === rowId ? { ...item, [columnId]: draftText } : item,
  )
  if (query.has('sorted')) {
    items.value = [...items.value].sort(
      (a, b) => Number(a.estimate) - Number(b.estimate),
    )
  }
}

const rowWindow = query.has('whole')
  ? undefined
  : useGhostDataGridRowWindow({
      rowHeight: 36,
      rowHeightMode: isMeasured ? 'measured' : 'fixed',
    })
const ranges = query.has('ranges') ? useGhostDataGridRanges() : undefined
const grid = useTemplateRef<GhostDataGridExposed>('grid')

declare global {
  interface Window {
    longGrid: {
      focusCell: (cell: DataGridCellKey) => boolean | undefined
      scrollToRow: UseGhostDataGridRowWindowReturn['scrollToRow'] | undefined
      setErrors: (errors: readonly DataGridCellError[]) => void
      lockControls: () => void
      getRange: () => DataGridRange['rowIds'] | undefined
      getText: () => string | undefined
      nextTick: () => Promise<void>
    }
  }
}
// ComboboxLongList.vue declares `longList`.
window.longList = {
  keys: () => items.value.map(({ id }) => id),
  setKeys(next) {
    items.value = next.map((id) => createItem(id))
  },
  count: () => items.value.length,
}
window.longGrid = {
  focusCell: (cell: DataGridCellKey) => grid.value?.focusCell(cell),
  scrollToRow: rowWindow?.scrollToRow,
  setErrors(next: readonly DataGridCellError[]) {
    errors.value = next
  },
  lockControls() {
    isLocked.value = true
  },
  getRange: () => ranges?.range.value?.rowIds,
  getText: () => ranges?.getText(),
  nextTick: () => nextTick(),
}

const viewport = { class: query.has('flat') ? 'scroller' : 'scroller limited' }
const widths = query.has('pins')
  ? { task: 260, owner: 400, estimate: 400, done: 400 }
  : undefined
</script>

<template>
  <div
    class="page"
    :class="{
      measured: isMeasured,
      sticky: !query.has('static'),
      whole: !rowWindow,
      zoomed: query.has('zoomed'),
    }"
  >
    <button type="button" data-testid="long-before">Before</button>
    <!-- The grid with every row gets the same box from the page. -->
    <component
      :is="rowWindow ? 'div' : 'section'"
      v-bind="rowWindow ? {} : viewport"
    >
      <GhostDataGrid
        ref="grid"
        aria-label="Long list"
        :data="items"
        :columns="columns"
        :get-row-id="(item: Item) => item.id"
        :cell-errors="errors"
        :column-widths="widths"
        :pinned-columns="widths && { task: 'start' }"
        :ranges="ranges"
        :row-window="rowWindow"
        :viewport-attrs="viewport"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks.</template>
      </GhostDataGrid>
    </component>
    <button type="button" data-testid="long-outside">Outside</button>
    <ol data-testid="long-log">
      <li v-for="(entry, index) in log" :key="index">{{ entry }}</li>
    </ol>
  </div>
</template>

<style>
body {
  margin: 0;
}

.page {
  padding: 20px;
}

.zoomed {
  zoom: 0.8;
}

/* Leaves room for the tests to resize the grid on both axes. */
.limited {
  max-block-size: 60dvh;
  overflow: auto;
}

.scroller [data-part='grid'] {
  inline-size: 100%;
  table-layout: fixed;
}

.scroller [data-part='columnheader'] {
  background: Canvas;
  block-size: 44px;
  box-sizing: border-box;
  padding-block: 0;
}

.sticky [data-part='columnheader'] {
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.sticky [data-part='columnheader'][data-pinned] {
  z-index: 3;
}

/* A grid with a row window does this itself. */
.sticky.whole :is([data-part='cell'], [data-part='cell'] *) {
  scroll-margin-block-start: 44px;
}

.page:not(.measured) [data-part='cell'] {
  block-size: 36px;
  box-sizing: border-box;
  overflow: hidden;
  padding-block: 0;
  white-space: nowrap;
}
</style>
