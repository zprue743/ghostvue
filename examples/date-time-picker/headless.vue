<script setup lang="ts">
import { shallowRef, useId } from 'vue'

import {
  GhostDatePickerInput,
  GhostDateTimePicker,
  GhostTimePickerInput,
  parseZonedDateTime,
  type ZonedDateTime,
} from '@ghostvue/vue'

const id = useId()
const backupAt = shallowRef<ZonedDateTime | null>(
  parseZonedDateTime('2027-11-07T01:30:00-05:00[America/Chicago]'),
)

/** "05:00" from an ISO text that ends in "-05:00[America/Chicago]". */
function offsetOf(moment: ZonedDateTime): string {
  return /[+-]\d\d:\d\d/.exec(moment.toString().slice(19))?.[0] ?? 'UTC'
}
</script>

<template>
  <fieldset class="backup">
    <legend>Next backup (Central Time)</legend>
    <GhostDateTimePicker
      v-slot="{ errors, occurrences, chooseOccurrence, value }"
      v-model="backupAt"
      time-zone="America/Chicago"
    >
      <label :for="`${id}-date`">Date</label>
      <GhostDatePickerInput :id="`${id}-date`" />
      <label :for="`${id}-time`">Time</label>
      <GhostTimePickerInput :id="`${id}-time`" />
      <div
        v-if="occurrences.length > 0"
        role="group"
        aria-label="This time occurs twice"
        class="backup__choice"
      >
        <button
          v-for="moment in occurrences"
          :key="moment.toString()"
          type="button"
          :aria-pressed="value?.compare(moment) === 0"
          @click="chooseOccurrence(moment)"
        >
          At offset {{ offsetOf(moment) }}
        </button>
      </div>
      <p v-for="error in errors" :key="error.code" class="backup__error">
        {{ error.message }}
      </p>
    </GhostDateTimePicker>
  </fieldset>
</template>

<style scoped>
.backup {
  border: 1px solid GrayText;
  color: CanvasText;
  display: grid;
  gap: 0.375rem;
  justify-items: start;
  margin: 0;
  min-inline-size: 0;
}

.backup__choice {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.backup__choice [aria-pressed='true'] {
  font-weight: 700;
  text-decoration: underline;
}

.backup__error {
  margin: 0;
}
</style>
