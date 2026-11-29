<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import {
  CalendarDate,
  type DateValue,
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

type OfficeId = 'austin' | 'berlin' | 'tokyo'

interface Office {
  label: string
  locale: string
  /** 0 = Sunday. Set explicitly: not every browser reports a locale's week start. */
  weekStartsOn: number
  /** The calendar names its grid with `Intl`; the month buttons need your copy. */
  previous: string
  next: string
}

const offices: Record<OfficeId, Office> = {
  austin: {
    label: 'Austin',
    locale: 'en-US',
    weekStartsOn: 0,
    previous: 'Previous month',
    next: 'Next month',
  },
  berlin: {
    label: 'Berlin',
    locale: 'de-DE',
    weekStartsOn: 1,
    previous: 'Vorheriger Monat',
    next: 'Nächster Monat',
  },
  tokyo: {
    label: 'Tokyo',
    locale: 'ja-JP',
    weekStartsOn: 0,
    previous: '前の月',
    next: '次の月',
  },
}

const officeId = shallowRef<OfficeId>('berlin')
const office = computed(() => offices[officeId.value])

const today = new CalendarDate(2024, 6, 3)
const visibleMonth = new CalendarDate(2024, 6, 1)
// A `CalendarDate` carries no locale: switching offices relabels the grid,
// but the selected day and the value sent to your API stay the same.
const reviewDay = shallowRef<DateValue>(new CalendarDate(2024, 6, 14))

const localDate = computed(() =>
  new Intl.DateTimeFormat(office.value.locale, {
    dateStyle: 'full',
    timeZone: 'UTC',
  }).format(reviewDay.value.toDate('UTC')),
)

function isOfficeId(value: string | undefined): value is OfficeId {
  return value !== undefined && Object.hasOwn(offices, value)
}

function selectOffice(value: string | undefined): void {
  // The segmented control reports `undefined` when its value is cleared;
  // keep the current office so the calendar always has a locale.
  if (isOfficeId(value)) officeId.value = value
}
</script>

<template>
  <GhostCard class="office-review">
    <template #header>
      <div class="office-review__header">
        <h2 class="office-review__title">Quarterly review</h2>
        <GhostSegmentedControl
          :model-value="officeId"
          aria-label="Office calendar"
          @update:model-value="selectOffice"
        >
          <GhostSegmentedControlItem
            v-for="(entry, id) in offices"
            :key="id"
            :value="id"
          >
            {{ entry.label }}
          </GhostSegmentedControlItem>
        </GhostSegmentedControl>
      </div>
    </template>

    <!--
      `lang` lets screen readers pronounce the localized month, weekday, and
      button names. The themed root forwards other attributes to the headless
      calendar, so the wrapper element carries it.
    -->
    <div :lang="office.locale">
      <GhostCalendar
        v-model="reviewDay"
        :locale="office.locale"
        :week-starts-on="office.weekStartsOn"
        :default-visible-month="visibleMonth"
        :today="today"
      >
        <GhostCalendarHeader class="office-review__nav">
          <GhostCalendarHeading />
          <GhostCalendarPrevButton :aria-label="office.previous" />
          <GhostCalendarNextButton :aria-label="office.next" />
        </GhostCalendarHeader>
        <GhostCalendarGrid />
      </GhostCalendar>
    </div>

    <template #footer>
      <div class="office-review__status" role="status" aria-live="polite">
        <dl class="office-review__summary">
          <div>
            <dt>{{ office.label }}</dt>
            <dd :lang="office.locale">{{ localDate }}</dd>
          </div>
          <div>
            <dt>Saved as</dt>
            <dd>
              <code>{{ reviewDay.toString() }}</code>
            </dd>
          </div>
        </dl>
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.office-review {
  inline-size: 100%;
  max-inline-size: 22rem;
}

.office-review__header {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.office-review__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

.office-review__nav :deep(.ghost-calendar-heading) {
  text-align: start;
}

.office-review__status {
  inline-size: 100%;
}

.office-review__summary {
  display: grid;
  gap: var(--ghost-space-gap-xs);
  font-size: var(--ghost-type-size-xs);
  inline-size: 100%;
  margin: 0;
}

.office-review__summary div {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
  justify-content: space-between;
}

.office-review__summary dt {
  color: var(--ghost-text-muted);
}

.office-review__summary dd {
  color: var(--ghost-surface-fg);
  font-variant-numeric: tabular-nums;
  margin: 0;
}
</style>
