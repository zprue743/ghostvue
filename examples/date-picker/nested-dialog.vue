<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  CalendarDate,
  GhostButton,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const reminder = shallowRef<GhostDatePickerValue>(null)
const today = new CalendarDate(2026, 11, 17)
</script>

<template>
  <div class="ghost-theme">
    <GhostDialog>
      <GhostDialogTrigger :as="GhostButton" variant="outline">
        Schedule reminder
      </GhostDialogTrigger>
      <GhostDialogOverlay />
      <GhostDialogContent>
        <GhostDialogTitle>Schedule reminder</GhostDialogTitle>
        <label for="date-picker-nested-date">Remind me on</label>
        <span class="reminder-dialog__row">
          <GhostDatePicker v-model="reminder" :today="today">
            <GhostDatePickerInput id="date-picker-nested-date" />
            <GhostDatePickerTrigger />
            <GhostDatePickerContent />
          </GhostDatePicker>
        </span>
        <GhostDialogClose :as="GhostButton" class="reminder-dialog__done">
          Done
        </GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>

<style scoped>
.reminder-dialog__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.reminder-dialog__done {
  justify-self: end;
}
</style>
