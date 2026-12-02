<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const date = shallowRef<GhostDatePickerValue>(new CalendarDate(2026, 11, 18))
const today = new CalendarDate(2026, 11, 17)
</script>

<template>
  <!-- English copy keeps the demo readable; the mirrored calendar and arrow
       keys come from dir="rtl", not from the locale. -->
  <div class="ghost-theme date-picker-rtl" dir="rtl">
    <label for="date-picker-rtl-date">Delivery date</label>
    <span class="date-picker-rtl__row">
      <GhostDatePicker v-model="date" locale="en-US" :today="today">
        <GhostDatePickerInput id="date-picker-rtl-date" dir="ltr" />
        <GhostDatePickerTrigger aria-label="Choose delivery date" />
        <GhostDatePickerContent
          dir="rtl"
          aria-label="Choose delivery date"
          close-label="Close calendar"
        />
      </GhostDatePicker>
    </span>
  </div>
</template>

<style scoped>
.date-picker-rtl {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}

.date-picker-rtl__row {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}
</style>
