<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
} from '@ghostvue/themes'

const submits = shallowRef(0)
</script>

<template>
  <form @submit.prevent="submits += 1">
    <GhostTimePicker name="empty">
      <GhostTimePickerInput aria-label="Empty" />
      <GhostTimePickerTrigger aria-label="Show times for Empty" />
      <GhostTimePickerContent />
    </GhostTimePicker>
    <GhostButton type="submit">Save</GhostButton>
    <output>{{ submits }}</output>
  </form>

  <GhostTimePicker>
    <GhostTimePickerInput aria-label="Without a list" />
  </GhostTimePicker>

  <GhostDialog>
    <GhostDialogTrigger>Open dialog</GhostDialogTrigger>
    <GhostDialogContent aria-describedby="">
      <GhostDialogTitle>Reminder</GhostDialogTitle>
      <GhostTimePicker :default-value="new Time(9)">
        <GhostTimePickerInput aria-label="In a dialog" />
        <GhostTimePickerTrigger aria-label="Show times" />
        <GhostTimePickerContent />
      </GhostTimePicker>
      <GhostButton>Done</GhostButton>
    </GhostDialogContent>
  </GhostDialog>

  <!-- At the end of the page, so the list has to open upwards. -->
  <div class="end">
    <GhostTimePicker :default-value="new Time(12)">
      <GhostTimePickerInput aria-label="At the end" size="sm" />
      <GhostTimePickerContent />
    </GhostTimePicker>
  </div>
</template>

<style scoped>
.end {
  inset-block-end: 0;
  position: fixed;
}
</style>
