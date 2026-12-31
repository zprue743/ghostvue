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
  GhostInputGroup,
  type GhostDatePickerValue,
} from '@ghostvue/themes'

const reminder = shallowRef<GhostDatePickerValue>(null)
const today = new CalendarDate(2026, 11, 17)
</script>

<template>
  <div>
    <GhostDialog>
      <GhostDialogTrigger :as="GhostButton" variant="outline">
        Schedule reminder
      </GhostDialogTrigger>
      <GhostDialogOverlay />
      <GhostDialogContent>
        <GhostDialogTitle>Schedule reminder</GhostDialogTitle>
        <label for="date-picker-nested-date">Remind me on</label>
        <GhostDatePicker v-model="reminder" :today="today">
          <GhostInputGroup id="date-picker-nested-date" v-slot="control">
            <GhostDatePickerInput v-bind="control" />
            <GhostDatePickerTrigger />
          </GhostInputGroup>
          <GhostDatePickerContent />
        </GhostDatePicker>
        <GhostDialogClose :as="GhostButton" class="reminder-dialog__done">
          Done
        </GhostDialogClose>
      </GhostDialogContent>
    </GhostDialog>
  </div>
</template>

<style scoped>
.reminder-dialog__done {
  justify-self: end;
}
</style>
