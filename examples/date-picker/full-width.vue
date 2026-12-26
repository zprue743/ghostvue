<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const today = new CalendarDate(2026, 12, 17)
const due = shallowRef<GhostDatePickerValue>(new CalendarDate(2026, 12, 28))
const period = shallowRef<GhostDatePickerValue>({
  start: new CalendarDate(2026, 12, 1),
  end: new CalendarDate(2026, 12, 26),
})
</script>

<template>
  <div class="invoice-dates">
    <GhostDatePicker v-model="due" :today="today" name="due">
      <GhostField>
        <GhostFieldLabel>Due date</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <div class="invoice-dates__row">
            <GhostDatePickerInput v-bind="field" block />
            <GhostDatePickerTrigger />
          </div>
        </GhostFieldControl>
      </GhostField>
      <GhostDatePickerContent />
    </GhostDatePicker>

    <div class="invoice-dates__row" role="group" aria-label="Billing period">
      <GhostDatePicker
        v-model="period"
        selection-mode="range"
        :today="today"
        name="period"
      >
        <div class="invoice-dates__pair">
          <GhostField class="invoice-dates__date">
            <GhostFieldLabel>Period start</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostDatePickerInput v-bind="field" part="start" block />
            </GhostFieldControl>
          </GhostField>
          <GhostField class="invoice-dates__date">
            <GhostFieldLabel>Period end</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostDatePickerInput v-bind="field" part="end" block />
            </GhostFieldControl>
          </GhostField>
        </div>
        <GhostDatePickerTrigger aria-label="Choose billing period" />
        <GhostDatePickerContent />
      </GhostDatePicker>
    </div>
  </div>
</template>

<style scoped>
.invoice-dates {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 26rem;
}

.invoice-dates__row {
  align-items: end;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

/* The two dates share a line while both fit, and wrap when they don't. */
.invoice-dates__pair {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.invoice-dates__date {
  flex: 1 1 0;
}
</style>
