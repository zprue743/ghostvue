<script setup lang="ts">
import { nextTick, ref, shallowRef, useTemplateRef } from 'vue'

import { GhostButton } from '@ghostvue/themes'
import {
  GhostDataGrid,
  useGhostDataGridRowWindow,
  type DataGridCellError,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css'

interface Part {
  id: string
  name: string
  shelf: string
  stock: number
}

const kinds = ['Bolt', 'Nut', 'Washer', 'Hinge', 'Bracket']
const parts = shallowRef(
  Array.from({ length: 10_000 }, (_, index): Part => ({
    id: `P-${String(index + 1).padStart(5, '0')}`,
    name: `${kinds[index % kinds.length] ?? ''} M${String(2 + (index % 11))}`,
    shelf: `${String.fromCharCode(65 + (index % 26))}${String((index % 40) + 1)}`,
    stock: (index * 37) % 500,
  })),
)

const columns: DataGridColumnDef<Part>[] = [
  { id: 'id', header: 'Part', accessorKey: 'id', rowHeader: true },
  { id: 'name', header: 'Name', accessorKey: 'name' },
  { id: 'shelf', header: 'Shelf', accessorKey: 'shelf', editable: true },
  {
    id: 'stock',
    header: 'In stock',
    accessorKey: 'stock',
    align: 'end',
    editable: true,
    editorInputMode: 'numeric',
  },
]
// Without widths, the columns would follow the rows that are in the page.
const columnWidths = { id: 120, name: 180, shelf: 130, stock: 210 }

// An error makes its row taller, so the heights are measured.
const rowWindow = useGhostDataGridRowWindow({
  rowHeight: 48,
  rowHeightMode: 'measured',
})

const grid = useTemplateRef<GhostDataGridExposed>('grid')
const cellErrors = ref<DataGridCellError[]>([])

function onEditRequest({ rowId, columnId, draftText }: DataGridEditRequest) {
  const text = draftText.trim()
  cellErrors.value = cellErrors.value.filter(
    (error) => error.rowId !== rowId || error.columnId !== columnId,
  )
  if (columnId === 'stock' && !/^\d+$/.test(text)) {
    cellErrors.value.push({
      rowId,
      columnId,
      draftText,
      message: 'Enter a whole number, such as 40.',
    })
    return
  }
  parts.value = parts.value.map((part) =>
    part.id !== rowId
      ? part
      : columnId === 'stock'
        ? { ...part, stock: Number(text) }
        : { ...part, shelf: text },
  )
}

/** The row does not have to be in the page. */
function goToPart() {
  grid.value?.focusCell({ rowId: 'P-07500', columnId: 'stock' })
}

/** The grid keeps the visible rows in place, so the app goes to the top. */
async function sortByStock() {
  parts.value = [...parts.value].sort((a, b) => a.stock - b.stock)
  await nextTick()
  const [first] = parts.value
  if (first) rowWindow.scrollToRow(first.id)
}
</script>

<template>
  <div class="parts ghost-themed-scope">
    <div class="parts-actions">
      <GhostButton size="sm" variant="outline" @click="goToPart">
        Go to part P-07500
      </GhostButton>
      <GhostButton size="sm" variant="outline" @click="sortByStock">
        Lowest stock first
      </GhostButton>
    </div>
    <GhostDataGrid
      ref="grid"
      aria-label="Parts in stock"
      :data="parts"
      :columns="columns"
      :column-widths="columnWidths"
      :get-row-id="(part) => part.id"
      :cell-errors="cellErrors"
      :row-window="rowWindow"
      :viewport-attrs="{ class: 'parts-viewport' }"
      @edit-request="onEditRequest"
    />
  </div>
</template>

<style scoped>
.parts-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-end: 1rem;
}

/* The rows scroll in here. Without a limit, all of them are in the page. */
.parts :deep(.parts-viewport) {
  inline-size: fit-content;
  max-block-size: 24rem;
  max-inline-size: 100%;
  scrollbar-gutter: stable;
}

.parts :deep([data-part='grid']) {
  background: var(--ghost-surface-bg);
}

.parts :deep([data-part='columnheader']) {
  background: var(--ghost-surface-bg);
  inset-block-start: 0;
  position: sticky;
  z-index: 1;
}

.parts :deep([data-align='end']) {
  font-variant-numeric: tabular-nums;
}
</style>
