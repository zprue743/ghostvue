<script setup lang="ts">
import { computed, shallowRef } from 'vue'

import { GhostConfigProvider } from '@ghostvue/vue'
import {
  CalendarDate,
  GhostCard,
  GhostDatePicker,
  GhostDatePickerCalendar,
  GhostDatePickerContent,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostNumberInput,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

type RegionId = 'us' | 'uk' | 'india'

const regions: Record<RegionId, { label: string; locale: string }> = {
  us: { label: 'United States', locale: 'en-US' },
  uk: { label: 'United Kingdom', locale: 'en-GB' },
  india: { label: 'India', locale: 'en-IN' },
}

const regionId = shallowRef<RegionId>('uk')
const locale = computed(() => regions[regionId.value].locale)

// Neither value depends on the locale, so switching region changes no data.
const dueDate = shallowRef<CalendarDate | null>(new CalendarDate(2027, 6, 14))
const amount = shallowRef<number | null>(1250000)
const today = new CalendarDate(2027, 6, 3)

const dueText = computed(() =>
  dueDate.value
    ? new Intl.DateTimeFormat(locale.value, {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(dueDate.value.toDate('UTC'))
    : 'Not set',
)

function selectRegion(value: string | undefined): void {
  if (value === 'us' || value === 'uk' || value === 'india') {
    regionId.value = value
  }
}

function setDueDate(value: unknown): void {
  dueDate.value = value instanceof CalendarDate ? value : null
}
</script>

<template>
  <GhostConfigProvider :locale="locale">
    <!-- The provider sets no `lang`. The element around the screen does. -->
    <GhostCard class="invoice-terms" :lang="locale">
      <template #header>
        <h2 class="invoice-terms__title">Invoice terms</h2>
      </template>

      <div class="invoice-terms__fields">
        <GhostSegmentedControl
          :model-value="regionId"
          aria-label="Billing region"
          @update:model-value="selectRegion"
        >
          <GhostSegmentedControlItem
            v-for="(region, id) in regions"
            :key="id"
            :value="id"
          >
            {{ region.label }}
          </GhostSegmentedControlItem>
        </GhostSegmentedControl>

        <GhostField id="invoice-amount">
          <GhostFieldLabel>Amount</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostNumberInput v-bind="field" v-model="amount" block />
          </GhostFieldControl>
        </GhostField>

        <div class="invoice-terms__due">
          <p>
            Due <strong>{{ dueText }}</strong>
          </p>
          <GhostDatePicker
            :model-value="dueDate"
            :today="today"
            @update:model-value="setDueDate"
          >
            <GhostDatePickerTrigger>Choose date</GhostDatePickerTrigger>
            <GhostDatePickerContent>
              <GhostDatePickerCalendar />
            </GhostDatePickerContent>
          </GhostDatePicker>
        </div>
      </div>
    </GhostCard>
  </GhostConfigProvider>
</template>

<style scoped>
.invoice-terms {
  inline-size: 100%;
  max-inline-size: 28rem;
}

.invoice-terms__title {
  font-size: 1.125rem;
  margin: 0;
}

.invoice-terms__fields {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1fr);
}

.invoice-terms__due {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: space-between;
}

.invoice-terms__due p {
  margin: 0;
}
</style>
