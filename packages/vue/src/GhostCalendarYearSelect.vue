<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

import { formatYearLabels } from './calendar-intl'
import type { GhostCalendarPartExposed } from './ghost-calendar'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  clampToCalendarBounds,
  injectCalendar,
  nearestAvailableMonth,
  useCalendarSelect,
  type CalendarSelectOption,
} from './use-calendar-select'

defineOptions({ inheritAttrs: false })

defineProps<
  /* @vue-ignore */ GhostHostAttributes<'select', 'value' | 'multiple'>
>()

const context = injectCalendar('GhostCalendarYearSelect')
const host = useTemplateRef<HTMLSelectElement>('host')

/** Years listed on a side that has no bound. */
const REACH = 100
const LAST_YEAR = 9999

const current = computed(() => context.visibleMonth.value.year)

const years = computed(() => {
  const anchor = clampToCalendarBounds(
    context.today.value ?? context.firstVisibleMonth,
    context,
  ).year
  const first = Math.max(context.minValue.value?.year ?? anchor - REACH, 1)
  const last = Math.min(
    context.maxValue.value?.year ?? anchor + REACH,
    LAST_YEAR,
  )
  const list = Array.from(
    { length: Math.max(last - first + 1, 0) },
    (_, index) => first + index,
  )
  // The buttons can move past either end.
  if (current.value < first) {
    list.unshift(current.value)
  } else if (current.value > last) {
    list.push(current.value)
  }
  return list
})

const options = computed<CalendarSelectOption[]>(() => {
  const labels = formatYearLabels(
    years.value,
    context.visibleMonth.value.month,
    context.locale.value,
  )
  return years.value.map((value, index) => ({
    value,
    label: labels[index] ?? String(value),
  }))
})

const { selectAttrs, handleChange } = useCalendarSelect({
  part: 'year-select',
  label: 'Year',
  context,
  host,
  current: () => current.value,
  monthFor: (year) =>
    nearestAvailableMonth(
      context.visibleMonth.value.set({ year, day: 1 }),
      context,
    ),
})

defineExpose<GhostCalendarPartExposed>({
  get element() {
    return host.value
  },
  focus(options?: FocusOptions) {
    host.value?.focus(options)
  },
  blur() {
    host.value?.blur()
  },
})
</script>

<template>
  <select ref="host" v-bind="selectAttrs" @change="handleChange">
    <option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :disabled="option.disabled"
      :selected="option.value === current"
    >
      {{ option.label }}
    </option>
  </select>
</template>
