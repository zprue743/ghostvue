<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'

import {
  CalendarDate,
  GhostButton,
  GhostDatePicker,
  GhostDatePickerCalendar,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostInputGroup,
  type GhostDatePickerInputExposed,
  type GhostDatePickerRange,
} from '@ghostvue/themes'

// Today in the time zone the report uses. The picker never reads the clock, so
// the server and the browser agree on it, and so do the presets.
const { today = new CalendarDate(2026, 11, 17) } = defineProps<{
  today?: CalendarDate
}>()

const period = shallowRef<GhostDatePickerRange | null>({
  start: new CalendarDate(2026, 11, 1),
  end: new CalendarDate(2026, 11, 14),
})

// Both ends count: seven days are today and the six before it.
const lastDays = (count: number): GhostDatePickerRange => ({
  start: today.subtract({ days: count - 1 }),
  end: today,
})

// The picker refuses a range that passes `max-value` and never shortens one,
// so the quarter ends today while it is still running.
const thisQuarter = (): GhostDatePickerRange => ({
  start: today.set({ month: today.month - ((today.month - 1) % 3), day: 1 }),
  end: today,
})

const presets = [
  { label: 'Today', range: () => lastDays(1) },
  { label: 'Last 7 days', range: () => lastDays(7) },
  { label: 'Last 30 days', range: () => lastDays(30) },
  { label: 'This quarter', range: thisQuarter },
]

const startInput = useTemplateRef<GhostDatePickerInputExposed>('start')

// The button disappears with the value, so focus needs a place to go.
function clearDates(clear: () => void) {
  clear()
  startInput.value?.focus()
}

const summary = computed(() =>
  period.value
    ? `Showing ${period.value.start.toString()} to ${period.value.end.toString()}`
    : 'Showing all dates',
)
</script>

<template>
  <div class="report-period">
    <div
      class="report-period__fields"
      role="group"
      aria-labelledby="report-period-label"
    >
      <span id="report-period-label" class="report-period__label">
        Report period
      </span>
      <GhostDatePicker
        v-slot="{ value, commit, clear }"
        v-model="period"
        selection-mode="range"
        :today="today"
        :max-value="today"
      >
        <GhostInputGroup v-slot="control">
          <GhostDatePickerInput
            v-bind="control"
            ref="start"
            part="start"
            aria-label="First day"
          />
        </GhostInputGroup>
        <GhostInputGroup v-slot="control">
          <GhostDatePickerInput
            v-bind="control"
            part="end"
            aria-label="Last day"
          />
          <GhostDatePickerTrigger aria-label="Choose report period" />
        </GhostInputGroup>
        <GhostButton
          v-if="value"
          variant="ghost"
          aria-label="Clear dates"
          @click="clearDates(clear)"
        >
          Clear
        </GhostButton>
        <GhostDatePickerContent>
          <div
            class="report-period__presets"
            role="group"
            aria-label="Quick ranges"
          >
            <GhostButton
              v-for="preset in presets"
              :key="preset.label"
              size="sm"
              variant="outline"
              @click="commit(preset.range())"
            >
              {{ preset.label }}
            </GhostButton>
          </div>
          <GhostDatePickerCalendar />
        </GhostDatePickerContent>
      </GhostDatePicker>
    </div>
    <p class="report-period__summary" role="status">{{ summary }}</p>
  </div>
</template>

<style scoped>
.report-period__fields {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.report-period__label {
  color: var(--ghost-text-default);
  flex-basis: 100%;
  font-weight: var(--ghost-type-weight-semibold);
}

.report-period__presets {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  grid-template-columns: 1fr 1fr;
  margin-block-end: var(--ghost-space-gap-sm);
}

/* A phone gives the calendar the full width of the dialog. */
@media (max-width: 24rem) {
  .report-period__presets {
    padding-inline-start: var(--ghost-space-gap-xs);
  }
}

.report-period__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin-block: var(--ghost-space-gap-sm) 0;
}
</style>
