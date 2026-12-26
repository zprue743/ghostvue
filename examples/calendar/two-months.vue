<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
} from 'vue'

import {
  CalendarDate,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  type GhostCalendarModelValue,
} from '@ghostvue/themes'

const today = new CalendarDate(2027, 3, 10)
const month = shallowRef(new CalendarDate(2027, 3, 1))
const stay = shallowRef<GhostCalendarModelValue<'range'>>({
  start: new CalendarDate(2027, 3, 26),
  end: new CalendarDate(2027, 4, 4),
})

// Two grids of 44px touch targets fit from here. Below it one month is shown,
// and it is not rendered twice for a screen reader to find.
const TWO_GRIDS = 640
const root = useTemplateRef<HTMLElement>('root')
const isWide = shallowRef(true)
let observer: ResizeObserver | undefined

onMounted(() => {
  if (!root.value || !('ResizeObserver' in window)) {
    return
  }
  observer = new ResizeObserver(([entry]) => {
    if (entry) {
      isWide.value = entry.contentRect.width >= TWO_GRIDS
    }
  })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())

const dayFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
const summary = computed(() => {
  const [start, end] = [stay.value.start, stay.value.end].map((day) =>
    dayFormat.format(day.toDate('UTC')),
  )
  return `Cabin booked from ${start ?? ''} to ${end ?? ''}`
})
</script>

<template>
  <div ref="root" class="cabin-stay">
    <div class="cabin-stay__months">
      <div class="cabin-stay__month">
        <GhostCalendar
          v-model="stay"
          v-model:visible-month="month"
          selection-mode="range"
          :today="today"
        >
          <GhostCalendarHeader>
            <GhostCalendarPrevButton />
            <GhostCalendarHeading
              :class="{ 'cabin-stay__heading--first': isWide }"
            />
            <GhostCalendarNextButton v-if="!isWide" />
          </GhostCalendarHeader>
          <GhostCalendarGrid />
        </GhostCalendar>
      </div>
      <div v-if="isWide" class="cabin-stay__month">
        <GhostCalendar
          v-model="stay"
          :visible-month="month.add({ months: 1 })"
          selection-mode="range"
          :today="today"
          @update:visible-month="month = $event.subtract({ months: 1 })"
        >
          <GhostCalendarHeader>
            <GhostCalendarHeading class="cabin-stay__heading--second" />
            <GhostCalendarNextButton />
          </GhostCalendarHeader>
          <GhostCalendarGrid />
        </GhostCalendar>
      </div>
    </div>
    <p class="cabin-stay__summary" role="status">{{ summary }}</p>
  </div>
</template>

<style scoped>
.cabin-stay {
  inline-size: 100%;
}

.cabin-stay__months {
  align-items: start;
  display: flex;
  gap: calc(2 * var(--ghost-space-gap-lg));
}

.cabin-stay__month {
  flex: 1;
  max-inline-size: 22rem;
  min-inline-size: 0;
}

/* Keeps each month name over the middle of its grid, beside one button. */
.cabin-stay__heading--first {
  margin-inline-end: calc(
    var(--ghost-control-size-sm-min) + var(--ghost-space-gap-xs)
  );
}

.cabin-stay__heading--second {
  margin-inline-start: calc(
    var(--ghost-control-size-sm-min) + var(--ghost-space-gap-xs)
  );
}

/* Each day is shown once, in its own month. */
.cabin-stay :deep([data-outside-month]) {
  visibility: hidden;
}

.cabin-stay__summary {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  margin-block: var(--ghost-space-gap-md) 0;
}
</style>
