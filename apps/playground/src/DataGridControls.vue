<script setup lang="ts">
import { h, nextTick, ref, shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostButton,
  GhostCheckbox,
  GhostDataGrid,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostNumberInput,
  GhostPopover,
  GhostPopoverClose,
  GhostPopoverContent,
  GhostPopoverTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type DataGridCellContext,
  type DataGridColumnDef,
  type DataGridEditRequest,
  type GhostDataGridExposed,
} from '@ghostvue/vue'

/*
 * One row per kind of control that the data grid guide says fits a cell. The
 * log lists every activation, so a test can count them.
 */

interface Task {
  id: string
  title: string
  status: string
  done: boolean
  days: number | null
  saving: boolean
}

type Context = DataGridCellContext<Task>

const task = (id: string, title: string): Task => ({
  id,
  title,
  status: 'open',
  done: false,
  days: 3,
  saving: false,
})

const tasks = ref<Task[]>([
  task('design', 'Design'),
  task('build', 'Build'),
  task('test', 'Test'),
])
const log = ref<string[]>([])
const grid = useTemplateRef<GhostDataGridExposed>('grid')
const today = new CalendarDate(2026, 12, 1)
const due = shallowRef(new CalendarDate(2026, 12, 9))

function update(id: string, changes: Partial<Task>) {
  tasks.value = tasks.value.map((entry) =>
    entry.id === id ? { ...entry, ...changes } : entry,
  )
}

const remove = (id: string) => {
  tasks.value = tasks.value.filter((entry) => entry.id !== id)
}

const button = (
  { row, controlTabindex }: Context,
  name: string,
  onClick: () => void,
  disabled = false,
) =>
  h(
    GhostButton,
    {
      tabindex: controlTabindex,
      'aria-label': `${name} ${row.title}`,
      disabled,
      onClick: () => {
        log.value = [...log.value, `${name} ${row.title}`]
        onClick()
      },
    },
    () => name,
  )

const actions = (context: Context) => {
  const { row } = context
  return [
    button(
      context,
      'Save',
      () => {
        update(row.id, { saving: true })
      },
      row.saving,
    ),
    button(context, 'Lower', () => {
      const others = tasks.value.filter((entry) => entry.id !== row.id)
      tasks.value = [...others, row]
    }),
    button(context, 'Delete', () => {
      remove(row.id)
    }),
  ]
}

const statusSelect = ({ row, controlTabindex }: Context) =>
  h(
    GhostSelect,
    {
      modelValue: row.status,
      'onUpdate:modelValue': (status: unknown) => {
        update(row.id, { status: String(status) })
      },
    },
    () => [
      h(
        GhostSelectTrigger,
        { tabindex: controlTabindex, 'aria-label': `Status of ${row.title}` },
        () => h(GhostSelectValue),
      ),
      h(GhostSelectContent, null, () =>
        ['open', 'blocked', 'closed'].map((status) =>
          h(GhostSelectOption, { key: status, value: status }, () => status),
        ),
      ),
    ],
  )

const doneCheckbox = ({ row, controlTabindex }: Context) =>
  h(GhostCheckbox, {
    modelValue: row.done,
    tabindex: controlTabindex,
    'aria-label': `${row.title} is done`,
    'onUpdate:modelValue': (done: boolean) => {
      update(row.id, { done })
    },
  })

const dueDate = ({ row, controlTabindex }: Context) =>
  h(GhostDatePicker, { defaultValue: due.value, today }, () => [
    h(GhostDatePickerInput, {
      tabindex: controlTabindex,
      'aria-label': `Due date of ${row.title}`,
    }),
    h(GhostDatePickerTrigger, {
      tabindex: controlTabindex,
      'aria-label': `Choose a due date for ${row.title}`,
    }),
    h(GhostDatePickerContent),
  ])

const daysInput = ({ row, controlTabindex }: Context) =>
  h(GhostNumberInput, {
    modelValue: row.days,
    tabindex: controlTabindex,
    'aria-label': `Days for ${row.title}`,
    'onUpdate:modelValue': (days: number | null) => {
      update(row.id, { days })
    },
  })

const detailsDialog = ({ row, controlTabindex }: Context) =>
  h(GhostDialog, null, () => [
    h(
      GhostDialogTrigger,
      { tabindex: controlTabindex, 'aria-label': `Details of ${row.title}` },
      () => 'Details',
    ),
    h(GhostDialogContent, { class: 'surface' }, () => [
      h(GhostDialogTitle, null, () => `${row.title} details`),
      h(GhostDialogClose, null, () => 'Close'),
    ]),
  ])

const moreMenu = ({ row, controlTabindex }: Context) =>
  h(GhostDropdownMenu, null, () => [
    h(
      GhostDropdownMenuTrigger,
      { tabindex: controlTabindex, 'aria-label': `More for ${row.title}` },
      () => 'More',
    ),
    h(GhostDropdownMenuContent, { class: 'surface' }, () => [
      h(GhostDropdownMenuItem, null, () => 'Copy link'),
      h(
        GhostDropdownMenuItem,
        {
          onSelect: () => {
            void removeFromMenu(row.id)
          },
        },
        () => 'Remove',
      ),
    ]),
  ])

/* The menu's trigger goes away with the row, so the app moves focus. */
async function removeFromMenu(id: string) {
  const index = tasks.value.findIndex((entry) => entry.id === id)
  const neighbor = tasks.value[index + 1] ?? tasks.value[index - 1]
  remove(id)
  await nextTick()
  if (neighbor) grid.value?.focusCell({ rowId: neighbor.id, columnId: 'more' })
}

const notePopover = (
  { row, controlTabindex }: Context,
  portal: boolean | undefined,
) =>
  h(GhostPopover, null, () => [
    h(
      GhostPopoverTrigger,
      { tabindex: controlTabindex, 'aria-label': `Note on ${row.title}` },
      () => 'Note',
    ),
    h(
      GhostPopoverContent,
      {
        class: 'surface',
        'aria-label': `Note on ${row.title}`,
        ...(portal === undefined ? {} : { portal }),
      },
      () => [
        h('input', { type: 'text', 'aria-label': 'Note text' }),
        h(GhostPopoverClose, null, () => 'Close note'),
      ],
    ),
  ])

const titleColumn: DataGridColumnDef<Task> = {
  id: 'title',
  header: 'Task',
  accessorKey: 'title',
  rowHeader: true,
  editable: true,
}

const controls = (
  id: string,
  header: string,
  cell: NonNullable<DataGridColumnDef<Task>['cell']>,
): DataGridColumnDef<Task> => ({ id, header, controls: true, cell })

const columns: DataGridColumnDef<Task>[] = [
  titleColumn,
  controls('actions', 'Actions', actions),
  controls('status', 'Status', statusSelect),
  controls('done', 'Done', doneCheckbox),
  controls('due', 'Due', dueDate),
  controls('days', 'Days', daysInput),
  controls('details', 'Details', detailsDialog),
  controls('more', 'More', moreMenu),
  controls('note', 'Note', (context) => notePopover(context, undefined)),
]

const dialogColumns: DataGridColumnDef<Task>[] = [
  titleColumn,
  controls('status', 'Status', statusSelect),
  controls('note', 'Note', (context) => notePopover(context, false)),
]

function onEditRequest({ rowId, draftText }: DataGridEditRequest) {
  update(String(rowId), { title: draftText })
}
</script>

<template>
  <h1>Data grid controls fixture</h1>
  <button type="button">Before grid</button>
  <GhostDataGrid
    ref="grid"
    aria-label="Tasks"
    :data="tasks"
    :columns="columns"
    :get-row-id="(entry) => entry.id"
    edit-on-type
    @edit-request="onEditRequest"
  >
    <template #empty>No tasks.</template>
  </GhostDataGrid>
  <button type="button">After grid</button>
  <output aria-label="Activations">{{ log.join(', ') }}</output>

  <GhostDialog>
    <GhostDialogTrigger>Open dialog grid</GhostDialogTrigger>
    <GhostDialogContent class="surface">
      <GhostDialogTitle>Dialog tasks</GhostDialogTitle>
      <GhostDataGrid
        aria-label="Dialog tasks"
        :data="tasks"
        :columns="dialogColumns"
        :get-row-id="(entry) => entry.id"
        @edit-request="onEditRequest"
      >
        <template #empty>No tasks.</template>
      </GhostDataGrid>
      <GhostDialogClose>Close dialog grid</GhostDialogClose>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style>
[data-part='cell'] {
  padding: 4px;
}

:focus-visible {
  outline: 2px solid currentColor;
}

.surface {
  background: white;
  border: 1px solid #888;
  padding: 8px;
}
</style>
