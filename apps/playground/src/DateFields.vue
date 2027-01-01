<script setup lang="ts">
import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInputGroup,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
} from '@ghostvue/themes'

/*
 * Browser fixture for date and time inputs that share a frame with their
 * button, and for a range as one band. The query sets `dir`, `mode` and
 * `theme`.
 *
 * The range goes over three weeks, and holds today and a day that is not
 * available. The second one starts before the month that is shown and ends
 * after it.
 */
const states = ['plain', 'readonly', 'disabled', 'invalid'] as const
const date = new CalendarDate(2026, 11, 12)
const calendars = {
  narrow: {
    start: new CalendarDate(2026, 11, 5),
    end: new CalendarDate(2026, 11, 24),
  },
  wide: {
    start: new CalendarDate(2026, 11, 5),
    end: new CalendarDate(2026, 11, 24),
  },
  months: {
    start: new CalendarDate(2026, 10, 30),
    end: new CalendarDate(2026, 12, 3),
  },
  single: { start: date, end: date },
}
const month = new CalendarDate(2026, 11, 1)
const isBooked = (day: CalendarDate) =>
  day.compare(new CalendarDate(2026, 11, 18)) === 0
</script>

<template>
  <h1>Date fields</h1>

  <section class="fields" data-testid="fields">
    <template v-for="state in states" :key="state">
      <GhostDatePicker
        :default-value="date"
        :readonly="state === 'readonly'"
        :disabled="state === 'disabled'"
      >
        <GhostField :invalid="state === 'invalid'" :data-testid="state">
          <GhostFieldLabel>Date {{ state }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostDatePickerInput v-bind="control" />
              <GhostDatePickerTrigger :aria-label="`Choose ${state} date`" />
            </GhostInputGroup>
          </GhostFieldControl>
          <GhostFieldDescription>Hint {{ state }}</GhostFieldDescription>
          <GhostFieldError>Error {{ state }}</GhostFieldError>
        </GhostField>
        <GhostDatePickerContent />
      </GhostDatePicker>
      <GhostTimePicker
        :readonly="state === 'readonly'"
        :disabled="state === 'disabled'"
      >
        <GhostField :invalid="state === 'invalid'">
          <GhostFieldLabel>Time {{ state }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-slot="control" v-bind="field">
              <GhostTimePickerInput v-bind="control" />
              <GhostTimePickerTrigger :aria-label="`Choose ${state} time`" />
            </GhostInputGroup>
          </GhostFieldControl>
          <GhostFieldDescription>Hint time {{ state }}</GhostFieldDescription>
          <GhostFieldError>Error time {{ state }}</GhostFieldError>
        </GhostField>
        <GhostTimePickerContent />
      </GhostTimePicker>
    </template>
  </section>

  <section class="text-trigger">
    <GhostDatePicker>
      <GhostDatePickerInput aria-label="Date alone" />
      <GhostDatePickerTrigger data-testid="text-trigger">
        Choose date
      </GhostDatePickerTrigger>
      <GhostDatePickerTrigger aria-label="Choose lone date" />
    </GhostDatePicker>
    <GhostTimePicker>
      <GhostTimePickerInput aria-label="Time alone" />
      <GhostTimePickerTrigger
        aria-label="Times"
        data-testid="text-time-trigger"
      >
        Times
      </GhostTimePickerTrigger>
      <GhostTimePickerTrigger aria-label="Choose lone time" />
      <GhostTimePickerContent />
    </GhostTimePicker>
  </section>

  <section class="calendars">
    <div
      v-for="(range, name) in calendars"
      :key="name"
      :class="name"
      :data-testid="name"
    >
      <GhostCalendar
        selection-mode="range"
        :default-value="range"
        :default-visible-month="month"
        :today="date"
        :is-date-disabled="isBooked"
      >
        <GhostCalendarHeader :aria-label="`Months of ${name}`">
          <GhostCalendarHeading as="p" />
        </GhostCalendarHeader>
        <GhostCalendarGrid />
      </GhostCalendar>
    </div>
  </section>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 1rem;
  grid-template-columns: 11rem 10rem;
}

.text-trigger {
  display: flex;
  gap: 0.5rem;
  margin-block: 1rem;
}

.calendars {
  align-items: start;
  display: grid;
  gap: 1rem;
  justify-items: start;
}

.wide {
  inline-size: min(36rem, 100%);
}
</style>
