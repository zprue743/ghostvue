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
  GhostInputGroup,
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
          <GhostInputGroup v-slot="control" v-bind="field" block>
            <GhostDatePickerInput v-bind="control" />
            <GhostDatePickerTrigger />
          </GhostInputGroup>
        </GhostFieldControl>
      </GhostField>
      <GhostDatePickerContent />
    </GhostDatePicker>

    <div class="invoice-dates__pair" role="group" aria-label="Billing period">
      <GhostDatePicker
        v-model="period"
        selection-mode="range"
        :today="today"
        name="period"
      >
        <GhostField class="invoice-dates__date">
          <GhostFieldLabel>Period start</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field" block>
              <GhostDatePickerInput v-bind="control" part="start" />
            </GhostInputGroup>
          </GhostFieldControl>
        </GhostField>
        <GhostField class="invoice-dates__date">
          <GhostFieldLabel>Period end</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field" block>
              <GhostDatePickerInput v-bind="control" part="end" />
              <GhostDatePickerTrigger aria-label="Choose billing period" />
            </GhostInputGroup>
          </GhostFieldControl>
        </GhostField>
        <GhostDatePickerContent />
      </GhostDatePicker>
    </div>
  </div>
</template>

<style scoped>
.invoice-dates {
  display: grid;
  gap: var(--ghost-space-stack-md);
  /* The field gets narrower than a date where there is no room for it. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 26rem;
}

/* The two dates share a line while both fit, and wrap when they don't. */
.invoice-dates__pair {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.invoice-dates__date {
  flex: 1 1 0;
  max-inline-size: 100%;
}
</style>
