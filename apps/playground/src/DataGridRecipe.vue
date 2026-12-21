<script setup lang="ts">
import { GhostDataGrid, type DataGridColumnDef } from '@ghostvue/vue'

import EstimateEditor from '../../../examples/data-grid/estimate-editor.vue'

/*
 * Browser fixture for the opt-in data grid recipe
 * (tests/e2e/data-grid-recipe.spec.ts): the `data-grid/estimate-editor`
 * example itself, which imports the recipe and carries no grid CSS of its
 * own, so every grid visual comes from the recipe. Its Task and Owner cells
 * are read-only in every row; the tests reach the focused, editing and
 * invalid states through the keyboard. Below it, a grid with the same
 * columns and no rows shows the focused empty grid, which the example never
 * reaches.
 */

interface Task {
  id: string
  name: string
  owner: string
  estimate: number
}

const columns: DataGridColumnDef<Task>[] = [
  { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
  { id: 'owner', header: 'Owner', accessorKey: 'owner' },
  {
    id: 'estimate',
    header: 'Estimate',
    accessorKey: 'estimate',
    editable: true,
  },
]

const noTasks: Task[] = []
</script>

<template>
  <div class="data-grid-recipe-page">
    <h1>Sprint estimates</h1>
    <EstimateEditor />
    <h2 id="next-sprint-heading">Next sprint</h2>
    <GhostDataGrid
      aria-labelledby="next-sprint-heading"
      :data="noTasks"
      :columns="columns"
      :get-row-id="(task) => task.id"
    >
      <template #empty>No tasks in this sprint.</template>
    </GhostDataGrid>
  </div>
</template>

<style scoped>
/* Page chrome only; nothing here reaches the grids. */
.data-grid-recipe-page {
  padding: 1rem;
}

h1 {
  font-size: 1.25rem;
  margin: 0 0 0.75rem;
}

h2 {
  font-size: 1rem;
  margin: 1.5rem 0 0.5rem;
}
</style>
