<script setup lang="ts">
import CalendarMonthYear from '../../../../examples/calendar/month-year.vue'
import CalendarThemed from '../../../../examples/calendar/themed.vue'
import DateTimePickerMeeting from '../../../../examples/date-time-picker/meeting.vue'
import TimePickerBasic from '../../../../examples/time-picker/basic.vue'

import GallerySpecimen from './GallerySpecimen.vue'
import DatePickerStates from './states/DatePickerStates.vue'
</script>

<template>
  <GallerySpecimen title="Calendar">
    <CalendarThemed />
    <CalendarMonthYear />
  </GallerySpecimen>
  <GallerySpecimen title="Date picker">
    <DatePickerStates />
  </GallerySpecimen>
  <GallerySpecimen title="Time picker">
    <TimePickerBasic />
  </GallerySpecimen>
  <GallerySpecimen title="Date and time picker">
    <DateTimePickerMeeting />
  </GallerySpecimen>
</template>
