<script
  setup
  lang="ts"
  generic="Mode extends GhostCalendarSelectionMode = 'single'"
>
import type { CalendarDate, DateValue } from '@internationalized/date'
import { computed, provide, shallowRef } from 'vue'

import {
  ghostCalendarContextKey,
  type GhostCalendarExposed,
  type GhostCalendarModelValue,
  type GhostCalendarSelection,
  type GhostCalendarSelectionMode,
  type GhostCalendarValue,
} from './ghost-calendar'
import { useConfigLocale } from './ghost-config-provider'
import { applyCalendarFocusTabStops } from './sync-calendar-focus-tab-stops'
import { useGhostCalendar } from './use-ghost-calendar'
import { useGhostVisuallyHidden } from './use-ghost-visually-hidden'

const props = withDefaults(
  defineProps<{
    /**
     * Controlled selection. Omit for uncontrolled state; `null` is a
     * controlled empty selection that ignores `defaultValue`.
     */
    modelValue?: GhostCalendarValue | readonly DateValue[] | null
    defaultValue?: GhostCalendarValue | readonly DateValue[]
    /**
     * `single` selects one date; `range` selects an inclusive `{ start, end }`
     * range over two activations; `multiple` adds and removes single dates in
     * an array. Sets the type of the `update:modelValue`
     * payload.
     */
    // The SFC compiler reads the runtime type from the union, not from `Mode`.
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    selectionMode?: Mode & GhostCalendarSelectionMode
    minValue?: CalendarDate | undefined
    maxValue?: CalendarDate | undefined
    isDateDisabled?: ((date: CalendarDate) => boolean) | undefined
    /**
     * Locale for dates. When not set, the nearest `GhostConfigProvider` decides,
     * then `'en-US'`.
     */
    locale?: string | undefined
    weekStartsOn?: number | undefined
    visibleMonth?: CalendarDate | undefined
    defaultVisibleMonth?: CalendarDate | undefined
    today?: CalendarDate | undefined
    disabled?: boolean
  }>(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    // The generic default is `'single'` too; only the type needs help.
    selectionMode: 'single' as never,
    minValue: undefined,
    maxValue: undefined,
    isDateDisabled: undefined,
    locale: undefined,
    weekStartsOn: undefined,
    visibleMonth: undefined,
    defaultVisibleMonth: undefined,
    today: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: GhostCalendarModelValue<Mode>]
  /**
   * Once per accepted date activation, after `update:modelValue`. Also fires
   * when the date is already selected or a controlled parent ignores the
   * proposal; disabled or unavailable activations emit nothing.
   */
  select: [date: CalendarDate]
  'update:visibleMonth': [month: CalendarDate]
}>()

defineSlots<{
  default?(props: {
    modelValue: GhostCalendarSelection<Mode>
    visibleMonth: CalendarDate
    selectionMode: GhostCalendarSelectionMode
  }): unknown
}>()

const FOCUSABLE_CELL_CONTROL =
  'button, [href], input, select, textarea, [tabindex]'

const gridElement = shallowRef<HTMLElement | null>(null)
const liveRegion = useGhostVisuallyHidden()

const resolvedLocale = useConfigLocale(props)

const calendar = useGhostCalendar({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  selectionMode: (): GhostCalendarSelectionMode =>
    props.selectionMode ?? 'single',
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  isDateDisabled: () => props.isDateDisabled,
  locale: resolvedLocale,
  weekStartsOn: () => props.weekStartsOn,
  visibleMonth: () => props.visibleMonth,
  defaultVisibleMonth: () => props.defaultVisibleMonth,
  today: () => props.today,
  disabled: () => props.disabled,
  onValueChange: (next) => {
    // Sound: the only write is `selectDate`, which builds the mode's shape
    // from calendar dates.
    emit('update:modelValue', next as GhostCalendarModelValue<Mode>)
  },
  onSelect: (date) => {
    emit('select', date)
  },
  onVisibleMonthChange: (month) => {
    emit('update:visibleMonth', month)
  },
})

/** Date key of the grid's tab stop; unset when no visible date can take focus. */
function tabStopKey(): string | undefined {
  return calendar.gridDates.value.find(calendar.isDateFocused)?.toString()
}

/**
 * Control for the roving focus date inside the mounted grid. Reads the cell by
 * its date key rather than its `tabindex`, because tab stops are synced in a
 * post-flush watcher that may not have run yet when a wrapper asks.
 */
function resolveFocusTarget(): HTMLElement | null {
  const grid = gridElement.value
  const dateKey = tabStopKey()
  if (!grid || !dateKey) {
    return null
  }
  const cell = grid.querySelector<HTMLElement>(
    `[data-ghost-calendar-date="${dateKey}"]`,
  )
  if (!cell) {
    return null
  }
  return cell.matches(FOCUSABLE_CELL_CONTROL)
    ? cell
    : cell.querySelector<HTMLElement>(FOCUSABLE_CELL_CONTROL)
}

defineExpose<GhostCalendarExposed>({
  get element() {
    return null
  },
})

provide(ghostCalendarContextKey, {
  ...calendar,
  minValue: computed(() => props.minValue),
  maxValue: computed(() => props.maxValue),
  firstVisibleMonth: calendar.visibleMonth.value,
  setGridElement(element: HTMLElement | null) {
    gridElement.value = element
  },
  syncFocusedTabStops(gridRoot: HTMLElement) {
    // Non-button cells have no native `disabled`, so a disabled root must
    // clear their tab stop here too.
    applyCalendarFocusTabStops(
      gridRoot,
      calendar.disabled.value ? undefined : tabStopKey(),
    )
  },
  focusTarget: {
    ready: computed(() => gridElement.value !== null),
    resolve: resolveFocusTarget,
  },
})
</script>

<template>
  <slot
    :model-value="calendar.modelValue.value as GhostCalendarSelection<Mode>"
    :visible-month="calendar.visibleMonth.value"
    :selection-mode="calendar.selectionMode.value"
  />
  <span
    aria-live="polite"
    class="ghost-calendar-live"
    v-bind="liveRegion.rootProps.value"
    >{{ calendar.announceMonth.value }}</span
  >
</template>
