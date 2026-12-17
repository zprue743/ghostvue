<script setup lang="ts">
import { isSameMonth } from '@internationalized/date'
import type { CalendarDate } from '@internationalized/date'
import { computed, inject, useAttrs, useTemplateRef, watch } from 'vue'

import { formatCalendarDateLabel } from './calendar-intl'
import {
  ghostCalendarContextKey,
  resolveCalendarHtmlElement,
  type GhostCalendarCellElement,
  type GhostCalendarContext,
  type GhostCalendarGridCellSlotProps,
  type GhostCalendarPartExposed,
} from './ghost-calendar'
import type { GhostHostAttributes } from './ghost-host-attributes'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      as?: GhostCalendarCellElement
      date: CalendarDate
    } & /* @vue-ignore */ GhostHostAttributes<'button'>
  >(),
  { as: 'button' },
)

defineSlots<{
  default?(props: GhostCalendarGridCellSlotProps): unknown
}>()

const injected = inject(ghostCalendarContextKey)
if (!injected) {
  throw new Error('GhostCalendarCell must be used inside GhostCalendar')
}
const context: GhostCalendarContext = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveCalendarHtmlElement(hostRef.value))
const isNativeButton = computed(() => props.as === 'button')

const focusDisabled = computed(() => context.isDateFocusDisabled(props.date))
const unavailable = computed(() => context.isDateUnavailable(props.date))
const selectionDisabled = computed(() =>
  context.isDateSelectionDisabled(props.date),
)
const focused = computed(() => context.isDateFocused(props.date))
const state = computed(() => context.getCellState(props.date))
const outsideMonth = computed(
  () => !isSameMonth(props.date, context.visibleMonth.value),
)
const isToday = computed(() => {
  const today = context.today.value
  return today ? props.date.compare(today) === 0 : false
})

// The cell's accessible name: a full localized date, never the visible day.
// The slot also passes it as `formattedDate`, a deprecated alias kept until
// at least 1.0 so existing #cell templates keep compiling.
const accessibleLabel = computed(() =>
  formatCalendarDateLabel(props.date, context.locale.value),
)

const selected = computed(
  () => state.value !== 'none' && state.value !== 'range-middle',
)

// Dates outside min/max, and every date of a disabled root, cannot take focus.
const receivesTabStop = computed(() => focused.value && !focusDisabled.value)

const cellAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  delete rest['type']
  delete rest['tabindex']
  const base: Record<string, unknown> = {
    ...rest,
    role: 'gridcell',
    class: ['ghost-calendar-cell', attrs.class],
    'data-part': 'cell',
    'data-ghost-calendar': '',
    'data-ghost-calendar-date': props.date.toString(),
    'data-outside-month': outsideMonth.value ? '' : undefined,
    'data-today': isToday.value ? '' : undefined,
    // Announces "current date" so today is not conveyed by styling alone.
    'aria-current': isToday.value ? 'date' : undefined,
    'data-state': state.value,
    tabindex: receivesTabStop.value ? 0 : -1,
    'aria-label': accessibleLabel.value,
    'aria-selected': state.value === 'none' ? 'false' : 'true',
  }

  if (isNativeButton.value) {
    base['type'] = attrs['type'] ?? 'button'
    base['disabled'] = focusDisabled.value
    if (
      (unavailable.value || outsideMonth.value) &&
      !focusDisabled.value &&
      !context.disabled.value
    ) {
      base['aria-disabled'] = 'true'
    }
  } else if (selectionDisabled.value || context.disabled.value) {
    base['aria-disabled'] = 'true'
  }

  return base
})

watch(
  () => [focused.value, context.disabled.value] as const,
  () => {
    const grid = element.value?.closest('[data-part="grid"]')
    if (grid instanceof HTMLElement) {
      context.syncFocusedTabStops(grid)
    }
  },
  { flush: 'post' },
)

function handleClick(event: MouseEvent) {
  if (selectionDisabled.value || context.disabled.value) {
    event.preventDefault()
    return
  }
  context.selectDate(props.date)
}

function handleFocus() {
  if (!context.disabled.value) {
    context.setFocusedDate(props.date, { announce: false })
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    if (selectionDisabled.value || context.disabled.value) {
      event.preventDefault()
      return
    }
    if (!(element.value instanceof HTMLButtonElement)) {
      event.preventDefault()
      context.selectDate(props.date)
    }
  }
}

defineExpose<GhostCalendarPartExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    v-bind="cellAttrs"
    @click="handleClick"
    @focus="handleFocus"
    @keydown="handleKeydown"
  >
    <slot
      :date="date"
      :disabled="selectionDisabled"
      :selected="selected"
      :focused="focused"
      :today="isToday"
      :outside-month="outsideMonth"
      :state="state"
      :accessible-label="accessibleLabel"
      :formatted-date="accessibleLabel"
    >
      {{ date.day }}
    </slot>
  </component>
</template>
