<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'

import { formatMonthNames } from './calendar-intl'
import type { GhostCalendarPartExposed } from './ghost-calendar'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  injectCalendar,
  nearestAvailableMonth,
  useCalendarSelect,
  type CalendarSelectOption,
} from './use-calendar-select'

defineOptions({ inheritAttrs: false })

defineProps<
  /* @vue-ignore */ GhostHostAttributes<'select', 'value' | 'multiple'>
>()

const context = injectCalendar('GhostCalendarMonthSelect')
const host = useTemplateRef<HTMLSelectElement>('host')

const current = computed(() => context.visibleMonth.value.month)

const names = computed(() => formatMonthNames(context.locale.value))

const options = computed<CalendarSelectOption[]>(() =>
  names.value.map((label, index) => {
    const month = context.visibleMonth.value.set({ month: index + 1, day: 1 })
    return {
      value: index + 1,
      label,
      // A month without a date inside the bounds.
      disabled: nearestAvailableMonth(month, context).compare(month) !== 0,
    }
  }),
)

const { selectAttrs, handleChange } = useCalendarSelect({
  part: 'month-select',
  label: 'Month',
  context,
  host,
  current: () => current.value,
  monthFor: (month) => context.visibleMonth.value.set({ month, day: 1 }),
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
