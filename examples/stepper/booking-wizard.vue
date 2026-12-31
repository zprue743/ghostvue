<script setup lang="ts">
import { computed, nextTick, ref, shallowReactive, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostInputGroup,
  GhostNumberInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostStepper,
  useGhostForm,
  type CalendarDate,
  type StandardSchemaV1,
} from '@ghostvue/themes'

interface Booking {
  checkIn: CalendarDate | null
  checkOut: CalendarDate | null
  adults: number | null
  children: number | null
  roomId: string
  name: string
  email: string
}

const wizard = [
  { value: 'dates', label: 'Dates', fields: ['checkIn', 'checkOut'] },
  { value: 'guests', label: 'Guests', fields: ['adults', 'children'] },
  { value: 'room', label: 'Room', fields: ['roomId'] },
  { value: 'contact', label: 'Contact', fields: ['name', 'email'] },
  { value: 'review', label: 'Review', fields: [] },
] as const
type StepValue = (typeof wizard)[number]['value']

const rooms = [
  { id: 'standard', name: 'Standard queen', price: 129 },
  { id: 'deluxe', name: 'Deluxe king', price: 179 },
  { id: 'suite', name: 'Garden suite', price: 249 },
] as const

// The demo server already holds a booking for this address.
const REGISTERED_EMAIL = 'taken@example.com'

function issuesFor(data: Booking): StandardSchemaV1.Issue[] {
  const issues: StandardSchemaV1.Issue[] = []
  const add = (path: keyof Booking, message: string) => {
    issues.push({ message, path: [path] })
  }
  if (!data.checkIn) add('checkIn', 'Choose a check-in date.')
  if (!data.checkOut) add('checkOut', 'Choose a check-out date.')
  else if (data.checkIn && data.checkOut.compare(data.checkIn) < 1) {
    add('checkOut', 'Check out at least one night after check-in.')
  }
  if (data.adults === null || data.adults < 1 || data.adults > 4) {
    add('adults', 'Rooms take 1 to 4 adults.')
  }
  if (data.children === null || data.children < 0 || data.children > 3) {
    add('children', 'Rooms take up to 3 children.')
  }
  if (!data.roomId) add('roomId', 'Choose a room.')
  if (!data.name.trim()) add('name', 'Enter the name for the booking.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    add('email', 'Enter an email address for the confirmation.')
  }
  return issues
}

// Async, like a schema that checks availability: every pass takes a moment,
// so a newer pass can supersede an older one while the user types.
const schema: StandardSchemaV1<Booking, Booking> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    async validate(raw) {
      const data = raw as Booking
      await new Promise((resolve) => setTimeout(resolve, 150))
      const issues = issuesFor(data)
      return issues.length > 0 ? { issues } : { value: { ...data } }
    },
  },
}

// Shallow, so the dates stay plain `CalendarDate` objects rather than proxies.
const values = shallowReactive<Booking>({
  checkIn: null,
  checkOut: null,
  adults: 2,
  children: 0,
  roomId: '',
  name: '',
  email: '',
})

const current = ref<StepValue>('dates')
const completed = ref(new Set<StepValue>())
const confirmation = ref('')
const heading = useTemplateRef<HTMLHeadingElement>('heading')

const form = useGhostForm({
  schema,
  values,
  async onSubmit({ output, setFieldErrors }) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    if (output.email.trim().toLowerCase() === REGISTERED_EMAIL) {
      // A server error on a step the user already finished: the step turns
      // invalid, stays complete and navigable, and the app moves there
      // directly (a programmatic move, so no validation runs).
      setFieldErrors('email', [
        'This email already has a booking. Use another address.',
      ])
      current.value = 'contact'
      await nextTick()
      emailInput()?.focus()
      return
    }
    const room = rooms.find((option) => option.id === output.roomId)
    confirmation.value = `Booked the ${room?.name ?? 'room'} from ${formatDate(output.checkIn)} to ${formatDate(output.checkOut)}. Confirmation sent to ${output.email}.`
  },
  onInvalid() {
    // Mount the first step with an error before the form focuses its control.
    const first = wizard.find((step) => isStepInvalid(step.fields))
    if (first) current.value = first.value
  },
})

function isStepInvalid(fields: readonly (keyof Booking)[]): boolean {
  return fields.some((path) => form.isFieldInvalid(path))
}

const steps = computed(() =>
  wizard.map((step) => ({
    ...step,
    completed: completed.value.has(step.value),
    invalid: isStepInvalid(step.fields),
  })),
)

const indexOf = (value: StepValue) =>
  wizard.findIndex((step) => step.value === value)
const currentStep = computed(() => wizard[indexOf(current.value)] ?? wizard[0])
const previousValue = computed(() => wizard[indexOf(current.value) - 1]?.value)
const nextValue = computed(() => wizard[indexOf(current.value) + 1]?.value)

function emailInput(): HTMLInputElement | null {
  return (
    form.element.value?.querySelector<HTMLInputElement>(
      'input[name="email"]',
    ) ?? null
  )
}

let request = 0

/**
 * The one move function for the stepper, Next and Back. Moving forward checks
 * the step being left in one schema pass. `validateFields` waits for a check
 * that an edit started meanwhile, so only `valid` lets the move happen; a
 * `superseded` answer means a newer move or a reset took over. Focus stays on
 * the control the user pressed when the step is invalid.
 */
async function goTo(target: StepValue): Promise<void> {
  const id = ++request
  const from = wizard[indexOf(current.value)]
  if (from && indexOf(target) > indexOf(current.value)) {
    const { status } = await form.validateFields(from.fields)
    if (id !== request) return // a newer move superseded this one
    if (status !== 'valid') return
    completed.value = new Set(completed.value).add(from.value)
  }
  current.value = target
  confirmation.value = ''
  await nextTick()
  heading.value?.focus()
}

function formatDate(date: CalendarDate | null): string {
  return date?.toString() ?? '—'
}

function selectedRoomName(): string {
  return rooms.find((room) => room.id === values.roomId)?.name ?? '—'
}
</script>

<template>
  <div class="booking">
    <GhostStepper
      :steps="steps"
      :model-value="current"
      aria-label="Booking steps"
      @update:model-value="goTo"
    />

    <form class="booking__form" v-bind="form.formProps.value">
      <GhostCard as="section" aria-labelledby="booking-step-heading">
        <template #header>
          <h2
            id="booking-step-heading"
            ref="heading"
            class="booking__heading"
            tabindex="-1"
          >
            {{ currentStep.label }}
          </h2>
        </template>

        <div v-if="current === 'dates'" class="booking__fields">
          <GhostField name="checkIn" required>
            <GhostFieldLabel>Check-in</GhostFieldLabel>
            <GhostDatePicker v-model="values.checkIn">
              <GhostFieldControl v-slot="field">
                <GhostInputGroup v-slot="control" v-bind="field">
                  <GhostDatePickerInput v-bind="control" />
                  <GhostDatePickerTrigger aria-label="Choose check-in date" />
                </GhostInputGroup>
              </GhostFieldControl>
              <GhostDatePickerContent />
            </GhostDatePicker>
            <GhostFieldError />
          </GhostField>
          <GhostField name="checkOut" required>
            <GhostFieldLabel>Check-out</GhostFieldLabel>
            <GhostDatePicker v-model="values.checkOut">
              <GhostFieldControl v-slot="field">
                <GhostInputGroup v-slot="control" v-bind="field">
                  <GhostDatePickerInput v-bind="control" />
                  <GhostDatePickerTrigger aria-label="Choose check-out date" />
                </GhostInputGroup>
              </GhostFieldControl>
              <GhostDatePickerContent />
            </GhostDatePicker>
            <GhostFieldError />
          </GhostField>
        </div>

        <div v-else-if="current === 'guests'" class="booking__fields">
          <GhostField name="adults" required>
            <GhostFieldLabel>Adults</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostNumberInput
                v-bind="field"
                v-model="values.adults"
                :min="1"
                :max="4"
                name="adults"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
          <GhostField name="children">
            <GhostFieldLabel>Children</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostNumberInput
                v-bind="field"
                v-model="values.children"
                :min="0"
                :max="3"
                name="children"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </div>

        <div v-else-if="current === 'room'" class="booking__fields">
          <GhostField name="roomId" required>
            <GhostFieldLabel id="booking-room-label">Room</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostRadioGroup
                v-bind="field"
                v-model="values.roomId"
                aria-labelledby="booking-room-label"
                name="roomId"
              >
                <label
                  v-for="room in rooms"
                  :key="room.id"
                  class="booking__room"
                >
                  <GhostRadioGroupItem :value="room.id" />
                  {{ room.name }}, ${{ room.price }} a night
                </label>
              </GhostRadioGroup>
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </div>

        <div v-else-if="current === 'contact'" class="booking__fields">
          <GhostField name="name" required>
            <GhostFieldLabel>Name</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.name"
                name="name"
                autocomplete="name"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
          <GhostField name="email" required>
            <GhostFieldLabel>Email</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.email"
                type="email"
                name="email"
                autocomplete="email"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </div>

        <div v-else class="booking__fields">
          <dl class="booking__summary">
            <dt>Dates</dt>
            <dd>
              {{ formatDate(values.checkIn) }} to
              {{ formatDate(values.checkOut) }}
            </dd>
            <dt>Guests</dt>
            <dd>{{ values.adults }} adults, {{ values.children }} children</dd>
            <dt>Room</dt>
            <dd>{{ selectedRoomName() }}</dd>
            <dt>Contact</dt>
            <dd>{{ values.name }}, {{ values.email }}</dd>
          </dl>
          <p class="booking__hint">
            This demo server already has a booking for
            {{ REGISTERED_EMAIL }}. Use it to see a server error.
          </p>
        </div>

        <template #footer>
          <div class="booking__actions">
            <p class="booking__status" role="status">{{ confirmation }}</p>
            <GhostButton
              v-if="previousValue"
              variant="ghost"
              tone="neutral"
              @click="goTo(previousValue)"
            >
              Back
            </GhostButton>
            <GhostButton v-if="nextValue" @click="goTo(nextValue)">
              Next
            </GhostButton>
            <GhostButton
              v-else
              type="submit"
              :loading="form.isSubmitting.value"
            >
              Confirm booking
            </GhostButton>
          </div>
        </template>
      </GhostCard>
    </form>
  </div>
</template>

<style scoped>
.booking {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 40rem;
}

.booking__heading {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}

.booking__fields {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.booking__room {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.booking__summary {
  display: grid;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  grid-template-columns: max-content 1fr;
  margin: 0;
}

.booking__summary dt {
  color: var(--ghost-text-muted);
}

.booking__summary dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.booking__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.booking__hint {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.booking__status {
  color: var(--ghost-text-muted);
  flex: 1 1 12rem;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
