<script setup lang="ts">
import '@ghostvue/themes/recipes/gantt.css'
import {
  computed,
  defineComponent,
  reactive,
  shallowRef,
  useTemplateRef,
  watch,
  type SlotsType,
} from 'vue'

import { applyGanttChanges, setGanttTask } from '@ghostvue/core/gantt'
import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInlineAlert,
  GhostInput,
  GhostNumberInput,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostGanttBars,
  GhostGanttDivider,
  GhostGanttGrid,
  GhostGanttLinks,
  GhostGanttRoot,
  GhostGanttTable,
  GhostGanttTimeline,
  GhostGanttView,
  parseDate,
  useGhostGantt,
  type GanttChangeRequest,
  type GanttOutcome,
  type GanttProject,
  type GanttTask,
} from '@ghostvue/vue'

/*
 * A renovation that is planned by start and number of days, because that is what the
 * trades quote. `GhostGanttEditor` is left out, so its date pickers and calendar are
 * not loaded, and the dialog below is open while `editing` has an ID. Enter, F2 and
 * Edit dates set it. Dragging still works, and asks the same function.
 */

const day = (value: number) => new CalendarDate(2027, 6, value)
const range = { start: day(1), finish: day(24) }
const inspection = day(21)

const work = (
  id: string,
  title: string,
  start: number,
  finish: number,
): GanttTask => ({
  id,
  title,
  schedule: { kind: 'span', start: day(start), finish: day(finish) },
  editable: true,
})
const link = (from: string, to: string) => ({
  id: `${from}-${to}`,
  type: 'finish-to-start' as const,
  predecessorId: from,
  successorId: to,
})

const project = shallowRef<GanttProject>({
  tasks: [
    work('demolition', 'Demolition', 1, 3),
    work('plumbing', 'Plumbing', 4, 8),
    work('tiling', 'Tiling', 9, 15),
    {
      id: 'inspection',
      title: 'Inspection',
      schedule: { kind: 'milestone', date: inspection },
    },
  ],
  dependencies: [
    link('demolition', 'plumbing'),
    link('plumbing', 'tiling'),
    link('tiling', 'inspection'),
  ],
})

/* Stands for your server, which has the last word. */
async function requestChange({
  changes,
}: GanttChangeRequest): Promise<GanttOutcome> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  const changed = applyGanttChanges(project.value, changes)
  const isLate = changed.tasks.some(
    ({ schedule }) =>
      schedule.kind === 'span' && schedule.finish.compare(inspection) >= 0,
  )
  if (isLate) {
    return {
      status: 'rejected',
      message: 'The work has to end before the inspection on June 21.',
    }
  }
  project.value = changed
  return { status: 'accepted' }
}

interface WorkEditorSlot {
  /** The task whose editor is open. */
  readonly task: GanttTask | undefined
  readonly form: { start: string; days: number | null; refusal: string }
  readonly pending: boolean
  readonly save: () => Promise<void>
  readonly close: () => void
}

/*
 * In an app this is a file of its own, with the dialog as its template.
 * `useGhostGantt()` works in every component inside GhostGanttRoot.
 */
const WorkEditor = defineComponent({
  slots: Object as SlotsType<{ default: (editor: WorkEditorSlot) => unknown }>,
  setup(_props, { slots }) {
    const { closeEditor, editing, pending, request, shown } = useGhostGantt()
    const current = computed(() =>
      shown.value.tasks.find(({ id }) => id === editing.value),
    )
    const form = reactive<WorkEditorSlot['form']>({
      start: '',
      days: null,
      refusal: '',
    })
    watch(editing, () => {
      form.refusal = ''
      const schedule = current.value?.schedule
      if (schedule?.kind !== 'span') return
      form.start = schedule.start.toString()
      form.days = schedule.finish.compare(schedule.start) + 1
    })

    async function save(): Promise<void> {
      const task = current.value
      if (!task) return
      if (!form.start || form.days === null) {
        form.refusal = 'Enter a start and a number of days.'
        return
      }
      form.refusal = ''
      const start = parseDate(form.start)
      const finish = start.add({ days: form.days - 1 })
      const outcome = await request('edit', [
        setGanttTask(task, { schedule: { kind: 'span', start, finish } }),
      ])
      // The dialog can be closed while the request is on its way.
      if (editing.value !== task.id) return
      if (outcome.status === 'rejected') form.refusal = outcome.message
      if (outcome.status === 'accepted') closeEditor()
    }

    return () =>
      slots.default({
        task: current.value,
        form,
        pending: pending.value,
        save,
        close: closeEditor,
      })
  },
})

// The dialog teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="ghost-themed-scope">
    <GhostGanttRoot
      class="renovation"
      aria-label="Bathroom renovation"
      :tasks="project.tasks"
      :dependencies="project.dependencies"
      :columns="[]"
      :range="range"
      :request-change="requestChange"
    >
      <GhostGanttView>
        <GhostGanttTable />
        <GhostGanttDivider />
        <GhostGanttTimeline>
          <GhostGanttGrid />
          <GhostGanttLinks />
          <GhostGanttBars />
        </GhostGanttTimeline>
      </GhostGanttView>

      <WorkEditor v-slot="{ task, form, pending, save, close }">
        <GhostDialog :open="task !== undefined" @update:open="close">
          <GhostDialogOverlay :portal-to="portalHost ?? 'body'" />
          <GhostDialogContent v-if="task" :portal-to="portalHost ?? 'body'">
            <GhostDialogTitle>Plan {{ task.title }}</GhostDialogTitle>
            <form class="renovation__form" novalidate @submit.prevent="save">
              <GhostField>
                <GhostFieldLabel>Start</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostInput
                    v-bind="field"
                    v-model="form.start"
                    type="date"
                    block
                  />
                </GhostFieldControl>
              </GhostField>
              <GhostField>
                <GhostFieldLabel>Days of work</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostNumberInput
                    v-bind="field"
                    v-model="form.days"
                    :min="1"
                    :max="30"
                  />
                </GhostFieldControl>
              </GhostField>
              <!--
                An open dialog silences the page behind it, and with it the messages
                of the chart, so the dialog reads the reason out.
              -->
              <GhostInlineAlert
                v-if="form.refusal"
                announce="alert"
                tone="danger"
              >
                <template #message>{{ form.refusal }}</template>
              </GhostInlineAlert>
              <div class="renovation__actions">
                <GhostButton tone="neutral" variant="outline" @click="close">{{
                  pending ? 'Close' : 'Cancel'
                }}</GhostButton>
                <GhostButton type="submit" :loading="pending">Save</GhostButton>
              </div>
            </form>
          </GhostDialogContent>
        </GhostDialog>
      </WorkEditor>
    </GhostGanttRoot>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style scoped>
.renovation {
  --ghost-gantt-day-width: 1.5rem;
  --ghost-gantt-task-width: 8rem;
}

.renovation__form {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
}

.renovation__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  justify-content: flex-end;
}
</style>
