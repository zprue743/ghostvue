<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostInputGroup,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const date = shallowRef<GhostDatePickerValue>(new CalendarDate(2026, 11, 18))
const today = new CalendarDate(2026, 11, 17)
</script>

<template>
  <!-- English copy keeps the demo readable; the mirrored calendar and arrow
       keys come from dir="rtl", not from the locale. -->
  <div class="date-picker-rtl" dir="rtl">
    <label for="date-picker-rtl-date">Delivery date</label>
    <GhostDatePicker v-model="date" locale="en-US" :today="today">
      <GhostInputGroup id="date-picker-rtl-date" v-slot="control">
        <GhostDatePickerInput v-bind="control" dir="ltr" />
        <GhostDatePickerTrigger aria-label="Choose delivery date" />
      </GhostInputGroup>
      <GhostDatePickerContent
        dir="rtl"
        aria-label="Choose delivery date"
        close-label="Close calendar"
      />
    </GhostDatePicker>
  </div>
</template>

<style scoped>
.date-picker-rtl {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}
</style>
