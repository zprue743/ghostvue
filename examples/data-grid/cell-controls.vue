<script setup lang="ts">
import { h, ref } from 'vue'

import {
  GhostButton,
  GhostCheckbox,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'
import {
  GhostDataGrid,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type DataTableRowId,
} from '@ghostvue/vue'

// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css'

type Status = 'todo' | 'doing' | 'review'

interface Task {
  id: string
  title: string
  status: Status
  done: boolean
}

const statuses: { value: Status; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'In progress' },
  { value: 'review', label: 'In review' },
]

const tasks = ref<Task[]>([
  { id: 'copy', title: 'Launch copy', status: 'review', done: false },
  { id: 'demo', title: 'Demo video', status: 'doing', done: true },
  { id: 'faq', title: 'Pricing FAQ', status: 'todo', done: false },
])
const message = ref('')

function update(id: DataTableRowId, changes: Partial<Task>) {
  tasks.value = tasks.value.map((task) =>
    task.id === id ? { ...task, ...changes } : task,
  )
}

// The button goes away with its row. The grid then focuses the cell that takes
// its place, so the next task is one Enter away.
function remove(task: Task, done: string) {
  tasks.value = tasks.value.filter(({ id }) => id !== task.id)
  message.value = `${task.title} ${done}.`
}

// Every control in a `controls` column gets `tabindex: controlTabindex`. The
// grid stays one Tab stop, and Enter moves from the cell to its controls.
const columns: DataGridColumnDef<Task>[] = [
  {
    id: 'title',
    header: 'Task',
    accessorKey: 'title',
    rowHeader: true,
    editable: true,
    editorLabel: ({ row }) => `Title of ${row.title}`,
  },
  {
    id: 'status',
    header: 'Status',
    controls: true,
    cell: ({ row, rowId, controlTabindex }) =>
      h(
        GhostSelect,
        {
          modelValue: row.status,
          'onUpdate:modelValue': (value: unknown) => {
            const status = statuses.find((option) => option.value === value)
            if (status) update(rowId, { status: status.value })
          },
        },
        () => [
          h(
            GhostSelectTrigger,
            {
              class: 'launch-status',
              size: 'sm',
              tabindex: controlTabindex,
              'aria-label': `Status of ${row.title}`,
            },
            () => h(GhostSelectValue),
          ),
          h(GhostSelectContent, null, () =>
            statuses.map(({ value, label }) =>
              h(GhostSelectOption, { key: value, value }, () => label),
            ),
          ),
        ],
      ),
  },
  {
    id: 'done',
    header: 'Done',
    controls: true,
    cell: ({ row, rowId, controlTabindex }) =>
      h(GhostCheckbox, {
        modelValue: row.done,
        tabindex: controlTabindex,
        'aria-label': `${row.title} is done`,
        'onUpdate:modelValue': (done: boolean) => {
          update(rowId, { done })
        },
      }),
  },
  {
    id: 'actions',
    header: 'Actions',
    controls: true,
    cell: ({ row, controlTabindex }) =>
      h('div', { class: 'launch-actions' }, [
        h(
          GhostButton,
          {
            size: 'sm',
            variant: 'outline',
            tone: 'neutral',
            tabindex: controlTabindex,
            'aria-label': `Archive ${row.title}`,
            onClick: () => {
              remove(row, 'archived')
            },
          },
          () => 'Archive',
        ),
        h(
          GhostButton,
          {
            size: 'sm',
            variant: 'outline',
            tone: 'danger',
            tabindex: controlTabindex,
            'aria-label': `Delete ${row.title}`,
            onClick: () => {
              remove(row, 'deleted')
            },
          },
          () => 'Delete',
        ),
      ]),
  },
]

function onEditRequest({ rowId, draftText }: DataGridEditRequest) {
  const title = draftText.trim()
  if (title) update(rowId, { title })
}
</script>

<template>
  <div class="launch ghost-themed-scope">
    <p id="launch-keys">
      Press Enter to edit a task or to use the controls in a cell. Escape goes
      back to the cell.
    </p>
    <div
      class="ghost-table-scroll-container"
      role="region"
      aria-label="Launch tasks, scrollable"
      tabindex="0"
    >
      <GhostDataGrid
        aria-label="Launch tasks"
        aria-describedby="launch-keys"
        :data="tasks"
        :columns="columns"
        :get-row-id="(task) => task.id"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks left.</template>
      </GhostDataGrid>
    </div>
    <p role="status">{{ message }}</p>
  </div>
</template>

<style scoped>
.launch :deep(.launch-actions) {
  display: flex;
  gap: 0.5rem;
}

.launch :deep(.launch-status) {
  inline-size: 100%;
}

.launch :deep([data-part='columnheader'][data-column-id='status']) {
  inline-size: 10rem;
}
</style>
