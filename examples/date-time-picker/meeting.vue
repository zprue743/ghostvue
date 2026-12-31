<script setup lang="ts">
import { shallowReactive, shallowRef } from 'vue'

import {
  GhostForm,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostDateTimePickerOccurrence,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFieldset,
  GhostInputGroup,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseZonedDateTime,
  type ZonedDateTime,
} from '@ghostvue/themes'

interface Draft {
  starts: ZonedDateTime | null
}

interface Meeting {
  starts: ZonedDateTime
}

const opens = parseZonedDateTime('2027-06-07T08:00[America/Chicago]')
const closes = parseZonedDateTime('2027-12-17T18:00[America/Chicago]')

const values = shallowReactive<Draft>({ starts: null })
const saved = shallowRef('')

// The picker reports what it cannot use, so the schema only has to ask for a
// value.
const schema: StandardSchemaV1<Draft, Meeting> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(input) {
      const { starts } = input as Draft
      return starts
        ? { value: { starts } }
        : {
            issues: [{ message: 'Enter a date and time.', path: ['starts'] }],
          }
    },
  },
}

function save({ output }: GhostFormSubmitPayload<Meeting, Draft>) {
  saved.value = output.starts.toAbsoluteString()
}
</script>

<template>
  <GhostForm class="meeting" :schema="schema" :values="values" @submit="save">
    <GhostDateTimePicker
      v-model="values.starts"
      time-zone="America/Chicago"
      name="starts"
      :min-value="opens"
      :max-value="closes"
      :step="15"
      required
    >
      <GhostFieldset>
        <template #legend>Starts (Central Time)</template>
        <div class="halves">
          <GhostField name="starts">
            <GhostFieldLabel>Date</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInputGroup v-slot="control" v-bind="field">
                <GhostDatePickerInput v-bind="control" />
                <GhostDatePickerTrigger />
              </GhostInputGroup>
              <GhostDatePickerContent />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
          <GhostField name="startsTime">
            <GhostFieldLabel>Time</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInputGroup v-slot="control" v-bind="field">
                <GhostTimePickerInput v-bind="control" />
                <GhostTimePickerTrigger />
              </GhostInputGroup>
              <GhostTimePickerContent />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </div>
        <GhostDateTimePickerOccurrence />
      </GhostFieldset>
    </GhostDateTimePicker>
    <GhostButton type="submit">Schedule meeting</GhostButton>
    <p v-if="saved" class="saved" role="status">Saved as {{ saved }}.</p>
  </GhostForm>
</template>

<style scoped>
.meeting {
  display: grid;
  gap: var(--ghost-space-stack-md);
  justify-items: start;
  min-inline-size: 0;
}

.halves {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}

.saved {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
