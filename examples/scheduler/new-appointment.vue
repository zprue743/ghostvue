<script setup lang="ts">
import {
  computed,
  nextTick,
  ref,
  shallowReactive,
  shallowRef,
  useTemplateRef,
} from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
} from '@ghostvue/themes'
import {
  GhostForm,
  GhostScheduler,
  parseZonedDateTime,
  type GhostFormSubmitPayload,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerInterval,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
  type StandardSchemaV1,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * One repair stand in a bicycle workshop, on two days. `startCreate` lets
 * people draw a span on the empty timeline. The scheduler only reports the
 * span: this page opens its own form with it, shows it as `selectedInterval`
 * while the form is open, and adds the appointment on Save.
 *
 * Drawing needs a pointer. The New appointment button opens the same form
 * with the same fields, in both views, so nothing here depends on drawing.
 * An application that passes `startCreate` must have such a control.
 */

const zone = 'America/Chicago'
const at = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[${zone}]`)

const days = [
  { value: '2027-06-08', label: 'Tuesday, June 8' },
  { value: '2027-06-09', label: 'Wednesday, June 9' },
] as const

const range = { start: at('2027-06-08T08:00'), end: at('2027-06-09T18:00') }
const closed = [
  {
    label: 'Workshop closed',
    start: at('2027-06-08T18:00'),
    end: at('2027-06-09T08:00'),
  },
]

const appointments = shallowRef<readonly SchedulerEvent[]>([
  {
    id: 'tune-up',
    title: 'Tune-up',
    start: at('2027-06-08T09:00'),
    end: at('2027-06-08T10:30'),
    editable: true,
  },
  {
    id: 'wheel',
    title: 'Wheel build',
    start: at('2027-06-08T13:00'),
    end: at('2027-06-08T15:00'),
    editable: true,
  },
  {
    id: 'brakes',
    title: 'Brake service',
    start: at('2027-06-09T10:00'),
    end: at('2027-06-09T11:00'),
    editable: true,
  },
])

const overlaps = (a: SchedulerInterval, b: SchedulerInterval) =>
  a.start.compare(b.end) < 0 && b.start.compare(a.end) < 0

/* Why the stand cannot be booked for this time; `undefined` when it can. */
function refusal(wanted: SchedulerInterval, id?: string): string | undefined {
  const taken = appointments.value.find(
    (other) => other.id !== id && overlaps(wanted, other),
  )
  if (taken) return `The stand is taken by ${taken.title} at that time.`
  const outside =
    wanted.start.compare(range.start) < 0 || wanted.end.compare(range.end) > 0
  if (outside || closed.some((span) => overlaps(wanted, span))) {
    return 'The workshop is closed at that time.'
  }
  return undefined
}

function requestReschedule(request: SchedulerRequest): SchedulerOutcome {
  const { start, end } = request.proposed
  const message = refusal(request.proposed, request.eventId)
  if (message) return { status: 'rejected', message }
  appointments.value = appointments.value.map((appointment) =>
    appointment.id === request.eventId
      ? { ...appointment, start, end }
      : appointment,
  )
  return { status: 'accepted' }
}

const view = shallowRef<SchedulerView>('timeline')
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
// The form and the scheduler's editor teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')

const open = ref(false)

interface Draft {
  title: string
  day: string
  time: Time | null
  minutes: string
}

interface Appointment extends SchedulerInterval {
  title: string
}

// Shallow, because `Time` has private fields.
const values = shallowReactive<Draft>({
  title: '',
  day: days[0].value,
  time: null,
  minutes: '',
})

/* The form's times, or `undefined` without a start or a usable length. */
function intervalOf(form: Draft): SchedulerInterval | undefined {
  if (!form.time || !/^[1-9]\d{0,3}$/.test(form.minutes)) return undefined
  const start = at(`${form.day}T${form.time.toString()}`)
  return { start, end: start.add({ minutes: Number(form.minutes) }) }
}

const draft = computed(() => intervalOf(values))

// The time picker reports text it cannot read and blocks the submit itself.
const schema: StandardSchemaV1<Draft, Appointment> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(input) {
      const form = input as Draft
      const title = form.title.trim()
      const interval = intervalOf(form)
      const issues: { message: string; path: string[] }[] = []
      if (!title) {
        issues.push({
          message: 'Enter what the appointment is for.',
          path: ['title'],
        })
      }
      if (!form.time) {
        issues.push({ message: 'Enter a start time.', path: ['time'] })
      } else if (!interval) {
        issues.push({
          message: 'Enter a whole number of minutes, such as 45.',
          path: ['minutes'],
        })
      } else {
        // Checked on Save, so a time taken since the drawing is refused too.
        const message = refusal(interval)
        if (message) issues.push({ message, path: ['time'] })
      }
      return interval && issues.length === 0
        ? { value: { title, ...interval } }
        : { issues }
    },
  },
}

const two = (value: number) => String(value).padStart(2, '0')

/* `startCreate`: the drawn span fills the form. */
function openForm({ start, end }: SchedulerInterval): void {
  values.title = ''
  values.day = `${String(start.year)}-${two(start.month)}-${two(start.day)}`
  values.time = new Time(start.hour, start.minute)
  values.minutes = String(end.compare(start) / 60_000)
  open.value = true
}

function openEmptyForm(): void {
  openForm({ start: at('2027-06-08T11:00'), end: at('2027-06-08T12:00') })
}

let created = 0

/* Runs only when the schema passes. Until then the form keeps its text. */
async function save({
  output,
}: GhostFormSubmitPayload<Appointment, Draft>): Promise<void> {
  created += 1
  const id = `new-${String(created)}`
  appointments.value = [
    ...appointments.value,
    { id, ...output, editable: true },
  ]
  open.value = false
  await nextTick()
  // The event is in `events` now, so focus goes to it, not to the button.
  scheduler.value?.focusEvent(id)
}
</script>

<template>
  <div class="new-appointment ghost-themed-scope">
    <div class="new-appointment__toolbar">
      <GhostButton size="sm" @click="openEmptyForm"
        >New appointment</GhostButton
      >
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>
    <h2 id="new-appointment-heading" class="new-appointment__heading">
      Repair stand
    </h2>
    <GhostScheduler
      ref="scheduler"
      aria-labelledby="new-appointment-heading"
      :events="appointments"
      :time-zone="zone"
      :range="range"
      :view="view"
      :shaded-intervals="closed"
      :selected-interval="open ? draft : undefined"
      :start-create="openForm"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />

    <GhostDialog v-model:open="open">
      <GhostDialogOverlay :portal-to="portalHost ?? 'body'" />
      <GhostDialogContent :portal-to="portalHost ?? 'body'">
        <GhostDialogTitle>New appointment</GhostDialogTitle>
        <GhostDialogDescription>
          Times are in Central Time (America/Chicago).
        </GhostDialogDescription>
        <GhostForm
          class="new-appointment__form"
          :schema="schema"
          :values="values"
          @submit="save"
        >
          <GhostField name="title">
            <GhostFieldLabel required>Work</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput v-bind="field" v-model="values.title" block />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
          <GhostField name="day">
            <GhostFieldLabel>Date</GhostFieldLabel>
            <GhostSelect v-model="values.day">
              <GhostFieldControl v-slot="field">
                <GhostSelectTrigger v-bind="field">
                  <GhostSelectValue />
                </GhostSelectTrigger>
              </GhostFieldControl>
              <GhostSelectContent :portal-to="portalHost ?? 'body'">
                <GhostSelectOption
                  v-for="day in days"
                  :key="day.value"
                  :value="day.value"
                  >{{ day.label }}</GhostSelectOption
                >
              </GhostSelectContent>
            </GhostSelect>
          </GhostField>
          <div class="new-appointment__times">
            <GhostTimePicker v-model="values.time" name="time">
              <GhostField name="time">
                <GhostFieldLabel required>Start</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <div class="new-appointment__time">
                    <GhostTimePickerInput v-bind="field" block />
                    <GhostTimePickerTrigger aria-label="Show start times" />
                  </div>
                  <GhostTimePickerContent :portal-to="portalHost ?? 'body'" />
                </GhostFieldControl>
                <GhostFieldError />
              </GhostField>
            </GhostTimePicker>
            <GhostField name="minutes">
              <GhostFieldLabel required>Length in minutes</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput
                  v-bind="field"
                  v-model="values.minutes"
                  inputmode="numeric"
                  block
                />
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
          </div>
          <div class="new-appointment__actions">
            <GhostDialogClose :as="GhostButton" tone="neutral" variant="outline"
              >Cancel</GhostDialogClose
            >
            <GhostButton type="submit">Add appointment</GhostButton>
          </div>
        </GhostForm>
      </GhostDialogContent>
    </GhostDialog>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.new-appointment {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.new-appointment__toolbar {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  justify-content: space-between;
}

.new-appointment__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

.new-appointment__form {
  display: grid;
  gap: var(--ghost-space-stack-md, 1rem);
  margin-block-start: var(--ghost-space-stack-md, 1rem);
}

.new-appointment__times {
  align-items: start;
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: repeat(auto-fit, minmax(min(10rem, 100%), 1fr));
}

.new-appointment__time {
  display: flex;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.new-appointment__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  justify-content: flex-end;
}
</style>
