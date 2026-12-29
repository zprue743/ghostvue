<script setup lang="ts">
import { computed, h, ref, shallowRef, useTemplateRef } from 'vue'

import {
  GhostDataGrid,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  useGhostDataGridRanges,
  type DataGridColumnDef,
  type DataGridRangeEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

/*
 * Cell ranges of a data grid. `?rtl` is right to left, `?sticky` scrolls both
 * ways below a sticky header with a pinned column, `?css-pin` does the
 * same with CSS of the app, `?headers` puts the headers in
 * reach of the arrow keys, `?page` lets the page scroll, `?none` leaves out `ranges`, `?dialog` puts the grid into a dialog, `?dark` is
 * dark, and `?headless` drops the theme.
 */
const query = new URLSearchParams(window.location.search)
const has = (name: string): boolean => query.has(name)

interface Task {
  id: string
  title: string
  estimate: string
  spent: string
  owner: string
  notes: string
}

const tasks = shallowRef<readonly Task[]>(
  Array.from({ length: has('page') ? 60 : 20 }, (_, index) => ({
    id: String(index + 1),
    title: `Task ${String(index + 1)}`,
    estimate: String(index + 1),
    spent: String(20 - index),
    owner: index % 2 ? 'Ada' : 'Grace',
    notes: ['Tab\there', 'Say "hi"', 'Two\nlines', ''][index % 4] ?? '',
  })),
)

const columns: DataGridColumnDef<Task>[] = [
  { id: 'title', header: 'Task', accessorKey: 'title', rowHeader: true },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
  { id: 'spent', header: 'Spent', accessorKey: 'spent', editable: true },
  {
    id: 'owner',
    header: 'Owner',
    accessorKey: 'owner',
    controls: true,
    cell: ({ row, controlTabindex }) =>
      h(
        'button',
        {
          type: 'button',
          tabindex: controlTabindex,
          'aria-label': `${row.owner}, change owner of ${row.title}`,
        },
        row.owner,
      ),
  },
  { id: 'notes', header: 'Notes', accessorKey: 'notes', editable: true },
]
if (has('headers')) {
  for (const column of columns) column.headerCell = ({ label }) => label
}

const requests = ref<DataGridRangeEditRequest[]>([])

function apply(
  edits: readonly { rowId: unknown; columnId: string; text: string }[],
) {
  tasks.value = tasks.value.map((task) => {
    const next: Record<string, string> = { ...task }
    for (const edit of edits) {
      if (edit.rowId === task.id) next[edit.columnId] = edit.text
    }
    return { ...task, ...next }
  })
}

const ranges = useGhostDataGridRanges({
  onEditRequest: (request) => {
    requests.value.push(request)
    apply(
      request.edits.map(({ rowId, columnId, draftText }) => ({
        rowId,
        columnId,
        text: draftText,
      })),
    )
  },
})
const summary = computed(() => {
  const { value } = ranges.range
  return value
    ? `${value.rowIds.join()} / ${value.columnIds.join()}`
    : 'no range'
})

const isRemoved = ref(false)
const grid = useTemplateRef<GhostDataGridExposed>('grid')

Object.assign(window, {
  gridRanges: {
    requests: () => JSON.parse(JSON.stringify(requests.value)) as unknown,
    reverse: () => {
      tasks.value = [...tasks.value].reverse()
    },
    remove: () => {
      isRemoved.value = true
    },
    select: ranges.selectRange,
    text: ranges.getText,
    paste: ranges.pasteText,
    focus: (rowId: string, columnId: string) =>
      grid.value?.focusCell({ rowId, columnId }),
  },
})
</script>

<template>
  <div
    :class="[has('headless') ? 'plain' : 'ghost-theme', 'ranges-page']"
    :dir="has('rtl') ? 'rtl' : 'ltr'"
    :data-ghost-mode="has('dark') ? 'dark' : undefined"
  >
    <h1>Data grid ranges fixture</h1>
    <p>Some words to select</p>
    <button type="button">Before grid</button>
    <component
      :is="has('dialog') ? GhostDialog : 'div'"
      v-bind="has('dialog') ? { defaultOpen: true } : {}"
    >
      <component
        :is="has('dialog') ? GhostDialogContent : 'div'"
        :portal="has('dialog') ? false : undefined"
      >
        <GhostDialogTitle v-if="has('dialog')">Tasks dialog</GhostDialogTitle>
        <div
          :class="{
            scroller: !has('page'),
            sticky: has('sticky') || has('css-pin'),
          }"
        >
          <GhostDataGrid
            v-if="!isRemoved"
            ref="grid"
            aria-label="Tasks"
            :class="{ 'css-pin': has('css-pin') }"
            :data="tasks"
            :columns="columns"
            :get-row-id="(task) => task.id"
            :ranges="has('none') ? undefined : ranges"
            :pinned-columns="has('sticky') ? { title: 'start' } : undefined"
          />
        </div>
      </component>
    </component>
    <button type="button">After grid</button>
    <textarea aria-label="Elsewhere" rows="8" />
    <output aria-label="Range">{{ summary }}</output>
  </div>
</template>

<style>
.ranges-page .scroller {
  block-size: 260px;
  inline-size: 480px;
  overflow: auto;
}

.ranges-page .sticky [data-part='cell'] {
  scroll-margin-block-start: 3rem;
}

.ranges-page .sticky [data-part='columnheader'] {
  background: Canvas;
  block-size: 3rem;
  box-sizing: border-box;
  inset-block-start: 0;
  position: sticky;
  z-index: 2;
}

.ranges-page .sticky [data-part='columnheader'][data-pinned] {
  z-index: 3;
}

.ranges-page .css-pin {
  inline-size: 50rem;
  table-layout: fixed;
}

.ranges-page .css-pin [data-column-id='title'] {
  background: Canvas;
  inset-inline-start: 0;
  position: sticky;
  z-index: 1;
}

.ranges-page .css-pin [data-column-id]:not([data-column-id='title']) {
  scroll-margin-inline-start: 10rem;
}

.ranges-page.plain [aria-selected='true'] {
  background: Highlight;
  color: HighlightText;
}
</style>
