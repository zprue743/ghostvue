<script setup lang="ts">
import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
} from '@ghostvue/themes'

import { controlStates } from './control-states'

const today = new CalendarDate(2026, 11, 18)
const renewal = new CalendarDate(2026, 12, 1)
</script>

<template>
  <div class="dates">
    <GhostDatePicker
      v-for="{ label, invalid, disabled } in controlStates"
      :key="label"
      :default-value="renewal"
      :today="today"
      :invalid="invalid"
      :disabled="disabled"
    >
      <GhostField :invalid="invalid" :disabled="disabled">
        <GhostFieldLabel>{{ label }} renewal date</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <div class="dates__row">
            <GhostDatePickerInput v-bind="field" />
            <GhostDatePickerTrigger
              :aria-label="`Choose ${label.toLowerCase()} date`"
            />
          </div>
        </GhostFieldControl>
        <GhostFieldError v-if="invalid">This day has passed.</GhostFieldError>
      </GhostField>
      <GhostDatePickerContent />
    </GhostDatePicker>
  </div>
</template>

<style scoped>
.dates {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.dates__row {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-xs);
}
</style>
