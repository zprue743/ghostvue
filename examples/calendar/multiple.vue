<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
} from '@ghostvue/themes'

const LIMIT = 5

const today = new CalendarDate(2026, 11, 17)
const days = shallowRef<CalendarDate[]>([
  new CalendarDate(2026, 11, 19),
  new CalendarDate(2026, 11, 24),
  new CalendarDate(2026, 12, 3),
])
const refused = shallowRef(false)

// The calendar has no limit of its own. Not applying an update refuses it.
function updateDays(next: CalendarDate[]) {
  refused.value = next.length > LIMIT
  if (!refused.value) {
    days.value = next
  }
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const summary = computed(() => {
  const list = days.value.map((day) => dayFormat.format(day.toDate('UTC')))
  const count = `${String(list.length)} of ${String(LIMIT)} days`
  return list.length > 0 ? `${count}: ${list.join(', ')}` : count
})
</script>

<template>
  <GhostCard class="workshop-days">
    <template #header>
      <h2 class="workshop-days__title">Workshop days</h2>
    </template>

    <GhostCalendar
      :model-value="days"
      selection-mode="multiple"
      :min-value="today"
      :today="today"
      @update:model-value="updateDays"
    >
      <GhostCalendarHeader>
        <GhostCalendarPrevButton />
        <GhostCalendarHeading as="h3" />
        <GhostCalendarNextButton />
      </GhostCalendarHeader>
      <GhostCalendarGrid />
    </GhostCalendar>

    <template #footer>
      <p class="workshop-days__summary" role="status">
        {{ summary }}
        <strong v-if="refused">Remove a day to add another.</strong>
      </p>
    </template>
  </GhostCard>
</template>

<style scoped>
.workshop-days {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Very large text on a phone: the days need the room more than the card. */
@media (max-width: 19rem) {
  .workshop-days {
    padding-inline: var(--ghost-space-inset-2xs);
  }
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.workshop-days__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.workshop-days__summary {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.workshop-days__summary strong {
  display: block;
}
</style>
