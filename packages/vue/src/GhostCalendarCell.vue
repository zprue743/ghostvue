<script setup lang="ts">
import { isSameMonth } from '@internationalized/date'
import type { CalendarDate } from '@internationalized/date'
import { computed, inject, useAttrs, useTemplateRef, watch } from 'vue'

import { formatCalendarDateLabel } from './calendar-intl'
import {
  ghostCalendarContextKey,
  resolveCalendarHtmlElement,
  type GhostCalendarCellElement,
  type GhostCalendarCellText,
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
      /**
       * Returns the text that the day shows, day number included, when a slot
       * adds more than the number. The cell's name is then the full date, a
       * comma and this text, so what people see is in the name (WCAG 2.5.3).
       * Without side effects.
       */
      cellText?: GhostCalendarCellText | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'button'>
  >(),
  { as: 'button', cellText: undefined },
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

// What the cell's accessible name starts with: a full localized date.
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

const slotProps = computed<GhostCalendarGridCellSlotProps>(() => ({
  date: props.date,
  disabled: selectionDisabled.value,
  selected: selected.value,
  focused: focused.value,
  today: isToday.value,
  outsideMonth: outsideMonth.value,
  state: state.value,
  accessibleLabel: accessibleLabel.value,
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the alias must keep its value until removal.
  formattedDate: accessibleLabel.value,
}))

const cellAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  delete rest['type']
  delete rest['tabindex']
  const text = props.cellText?.(slotProps.value)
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
    'aria-label': accessibleLabel.value + (text ? `, ${text}` : ''),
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
    <slot v-bind="slotProps">
      {{ date.day }}
    </slot>
  </component>
</template>
