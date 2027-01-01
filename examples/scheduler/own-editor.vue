<script setup lang="ts">
import {
  computed,
  defineComponent,
  reactive,
  shallowRef,
  useTemplateRef,
  watch,
  type SlotsType,
} from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostInlineAlert,
  GhostRadioCard,
  GhostRadioGroup,
} from '@ghostvue/themes'
import {
  GhostSchedulerRoot,
  GhostSchedulerTimeline,
  parseZonedDateTime,
  useGhostScheduler,
  type SchedulerEvent,
  type SchedulerFormat,
  type SchedulerOutcome,
  type SchedulerRequest,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler-base.css'
import '@ghostvue/themes/recipes/scheduler-timeline.css'

/*
 * A clinic that moves a visit by choosing one of the free times, instead of
 * typing a date and a time. `GhostSchedulerEditor` is left out, so neither the
 * built-in editor nor its date picker is loaded, and the dialog below is open
 * while `editing` has an ID. Enter, Reschedule and `openReschedule` set it.
 *
 * `request` calls `requestReschedule` for the new start, as the built-in
 * editor and a drag do, and gives the outcome back. Dragging still works.
 */

const zone = 'America/Chicago'
const at = (time: string): ZonedDateTime =>
  parseZonedDateTime(`2027-06-08T${time}[${zone}]`)
const range = { start: at('08:00'), end: at('13:00') }

const visit = (
  id: string,
  title: string,
  start: string,
  end: string,
): SchedulerEvent => ({
  id,
  title,
  start: at(start),
  end: at(end),
  editable: true,
})

const visits = shallowRef<readonly SchedulerEvent[]>([
  visit('checkup', 'Checkup, Ada', '08:30', '09:00'),
  visit('vaccine', 'Vaccine, Mei', '09:30', '10:00'),
  visit('results', 'Test results, Tom', '10:30', '11:30'),
  visit('follow-up', 'Follow-up, Sam', '12:00', '12:30'),
])

/* Whether a time is free for a visit, leaving out the visit itself. */
function isFree(id: string, start: ZonedDateTime, end: ZonedDateTime): boolean {
  return visits.value.every(
    (other) =>
      other.id === id ||
      other.end.compare(start) <= 0 ||
      end.compare(other.start) <= 0,
  )
}

/* Every half hour at which the visit fits, without the one it has now. */
function freeTimes({ id, start, end }: SchedulerEvent): ZonedDateTime[] {
  const milliseconds = end.compare(start)
  const times: ZonedDateTime[] = []
  for (
    let time = range.start;
    time.add({ milliseconds }).compare(range.end) <= 0;
    time = time.add({ minutes: 30 })
  ) {
    if (
      time.compare(start) !== 0 &&
      isFree(id, time, time.add({ milliseconds }))
    )
      times.push(time)
  }
  return times
}

/*
 * Stands for the clinic's server, which has the last word. The doctor is out
 * from 11:30, and this page does not know that.
 */
async function requestReschedule({
  eventId,
  proposed,
}: SchedulerRequest): Promise<SchedulerOutcome> {
  await new Promise((resolve) => setTimeout(resolve, 400))
  const { start, end } = proposed
  if (start.compare(at('12:00')) < 0 && at('11:30').compare(end) < 0) {
    return {
      status: 'rejected',
      message: 'The doctor is out from 11:30 AM to noon.',
    }
  }
  if (!isFree(eventId, start, end)) {
    return { status: 'rejected', message: 'That time is taken.' }
  }
  visits.value = visits.value.map((item) =>
    item.id === eventId ? { ...item, start, end } : item,
  )
  return { status: 'accepted' }
}

interface VisitEditorSlot {
  /** The visit whose editor is open. */
  readonly visit: SchedulerEvent | undefined
  readonly times: readonly ZonedDateTime[]
  readonly form: { choice: string | undefined; refusal: string | undefined }
  readonly format: SchedulerFormat
  readonly pending: boolean
  readonly move: () => Promise<void>
  readonly close: () => void
}

/*
 * In an app this is a file of its own, with the dialog as its template.
 * `useGhostScheduler()` works in every component inside GhostSchedulerRoot.
 */
const VisitEditor = defineComponent({
  slots: Object as SlotsType<{ default: (editor: VisitEditorSlot) => unknown }>,
  setup(_props, { slots }) {
    const { closeEditor, editing, events, format, isPending, request } =
      useGhostScheduler()
    const current = computed(() =>
      events.value.find(({ id }) => id === editing.value),
    )
    const times = computed(() =>
      current.value ? freeTimes(current.value) : [],
    )
    const form = reactive<VisitEditorSlot['form']>({
      choice: undefined,
      refusal: undefined,
    })
    // Every visit starts with an empty form.
    watch(editing, () => {
      form.choice = undefined
      form.refusal = undefined
    })

    async function move(): Promise<void> {
      const id = editing.value
      const start = times.value.find((time) => time.toString() === form.choice)
      if (id === null) return
      if (!start) {
        form.refusal = 'Choose a time first.'
        return
      }
      form.refusal = undefined
      const outcome = await request(id, { start })
      // The dialog can be closed while the request is on its way.
      if (editing.value !== id) return
      if (outcome.status === 'rejected') form.refusal = outcome.message
      else closeEditor()
    }

    return () =>
      slots.default({
        visit: current.value,
        times: times.value,
        form,
        format,
        pending: isPending(editing.value ?? ''),
        move,
        close: closeEditor,
      })
  },
})

// The dialog teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="own-editor ghost-themed-scope">
    <h2 id="own-editor-heading" class="own-editor__heading">
      Visits on Tuesday, June 8
    </h2>
    <GhostSchedulerRoot
      aria-labelledby="own-editor-heading"
      :events="visits"
      :time-zone="zone"
      :range="range"
      :request-reschedule="requestReschedule"
    >
      <GhostSchedulerTimeline />

      <VisitEditor
        v-slot="{ visit: current, times, form, format, pending, move, close }"
      >
        <GhostDialog :open="current !== undefined" @update:open="close">
          <GhostDialogOverlay :portal-to="portalHost ?? 'body'" />
          <GhostDialogContent v-if="current" :portal-to="portalHost ?? 'body'">
            <GhostDialogTitle>Move {{ current.title }}</GhostDialogTitle>
            <GhostDialogDescription>
              Now {{ format.interval(current) }}.
            </GhostDialogDescription>
            <form class="own-editor__form" @submit.prevent="move">
              <GhostRadioGroup
                v-model="form.choice"
                name="time"
                class="own-editor__times"
                :disabled="pending"
              >
                <legend class="own-editor__legend">Free times</legend>
                <GhostRadioCard
                  v-for="time in times"
                  :key="time.toString()"
                  :value="time.toString()"
                  >{{ format.time(time) }}</GhostRadioCard
                >
              </GhostRadioGroup>
              <!--
                An open dialog silences the page behind it, and with it the
                messages of the scheduler, so the dialog reads the reason out.
              -->
              <GhostInlineAlert
                v-if="form.refusal"
                announce="alert"
                tone="danger"
              >
                <template #message>{{ form.refusal }}</template>
              </GhostInlineAlert>
              <div class="own-editor__actions">
                <GhostButton tone="neutral" variant="outline" @click="close">{{
                  pending ? 'Close' : 'Cancel'
                }}</GhostButton>
                <GhostButton type="submit" :loading="pending"
                  >Move visit</GhostButton
                >
              </div>
            </form>
          </GhostDialogContent>
        </GhostDialog>
      </VisitEditor>
    </GhostSchedulerRoot>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.own-editor {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;

  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.own-editor__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

.own-editor__form {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
}

.own-editor__times {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
}

.own-editor__legend {
  font-size: var(--ghost-type-size-sm, 0.875rem);
  font-weight: var(--ghost-type-weight-semibold, 600);
  margin-block-end: var(--ghost-space-gap-sm, 0.5rem);
  padding: 0;
}

.own-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  justify-content: flex-end;
}
</style>
