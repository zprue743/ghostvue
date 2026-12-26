<script setup lang="ts">
import { shallowReactive, shallowRef } from 'vue'

import {
  GhostForm,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseTime,
  Time,
} from '@ghostvue/themes'

interface Draft {
  time: Time | null
}

interface Appointment {
  time: Time
}

const opens = new Time(9)
const closes = new Time(17)
const booked = ['09:15', '09:30', '10:00', '14:30'].map((time) =>
  parseTime(time),
)

function isBooked(time: Time): boolean {
  return booked.some((other) => time.compare(other) === 0)
}

const values = shallowReactive<Draft>({ time: null })
const confirmed = shallowRef('')

// The picker reports text that it cannot use, so the schema only has to ask
// for a time.
const schema: StandardSchemaV1<Draft, Appointment> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(input) {
      const { time } = input as Draft
      return time
        ? { value: { time } }
        : { issues: [{ message: 'Choose a time.', path: ['time'] }] }
    },
  },
}

function book({ output }: GhostFormSubmitPayload<Appointment, Draft>) {
  confirmed.value = output.time.toString().slice(0, 5)
}
</script>

<template>
  <GhostForm
    class="appointment"
    :schema="schema"
    :values="values"
    @submit="book"
  >
    <GhostTimePicker
      v-model="values.time"
      name="time"
      :min-value="opens"
      :max-value="closes"
      :step="15"
      :list-step="15"
      :is-time-disabled="isBooked"
      :messages="{ unavailable: 'This time is booked. Choose another one.' }"
      required
    >
      <GhostField name="time">
        <GhostFieldLabel>Appointment on Tuesday</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <div class="time-row">
            <GhostTimePickerInput v-bind="field" />
            <GhostTimePickerTrigger aria-label="Show appointment times" />
          </div>
          <GhostTimePickerContent>
            <template #option="{ text, disabled }">
              {{ text }}
              <span v-if="disabled" class="booked">Booked</span>
            </template>
          </GhostTimePickerContent>
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
    </GhostTimePicker>
    <GhostButton type="submit">Book appointment</GhostButton>
    <p v-if="confirmed" role="status">Booked for {{ confirmed }}.</p>
  </GhostForm>
</template>

<style scoped>
.appointment {
  display: grid;
  gap: var(--ghost-space-stack-md);
  justify-items: start;
}

.time-row {
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.booked {
  font-size: var(--ghost-type-size-xs);
  margin-inline-start: auto;
}
</style>
