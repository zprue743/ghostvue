<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onMounted,
  onUnmounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostCalendarContextKey,
  resolveCalendarHtmlElement,
  type GhostCalendarContext,
  type GhostCalendarGridCellSlotProps,
  type GhostCalendarGridElement,
  type GhostCalendarPartExposed,
} from './ghost-calendar'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostCalendarCell from './GhostCalendarCell.vue'
import { resolveTextDirection } from './text-direction'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<
    {
      as?: GhostCalendarGridElement
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  { as: 'div' },
)

const injected = inject(ghostCalendarContextKey)
if (!injected) {
  throw new Error('GhostCalendarGrid must be used inside GhostCalendar')
}
const context: GhostCalendarContext = injected

const hostRef = useTemplateRef('host')
const element = computed(() => resolveCalendarHtmlElement(hostRef.value))
/** Set during grid keyboard moves so post-flush focus follows re-rendered cells. */
const pendingKeyboardFocus = shallowRef(false)

const attrs = useAttrs()

// Consumer attributes fall through like every other calendar part, and the
// consumer class is merged with the part class rather than replacing it. The
// grid role, part hooks, disabled state, and the heading relationship stay
// component-owned so the grid keeps its APG semantics; a consumer
// `aria-labelledby` applies only when no `GhostCalendarHeading` is mounted.
const gridAttrs = computed(() => ({
  ...attrs,
  role: 'grid',
  class: ['ghost-calendar-grid', attrs.class],
  'data-part': 'grid',
  'data-ghost-calendar': '',
  'aria-labelledby': context.headingId.value ?? attrs['aria-labelledby'],
  // The text of the heading that is missing.
  'aria-label':
    attrs['aria-label'] ??
    (context.headingId.value || attrs['aria-labelledby']
      ? undefined
      : context.monthYearLabel.value),
  'aria-multiselectable':
    context.selectionMode.value === 'multiple' ? 'true' : undefined,
  'aria-disabled': context.disabled.value ? 'true' : undefined,
}))

defineSlots<{
  default(): unknown
  cell(props: GhostCalendarGridCellSlotProps): unknown
}>()

function focusRovingTabStop(): void {
  const grid = element.value
  if (!grid) {
    return
  }
  context.syncFocusedTabStops(grid)
  grid
    .querySelector<HTMLElement>('[data-ghost-calendar-date][tabindex="0"]')
    ?.focus()
}

function moveKeyboardFocus(action: () => void): void {
  pendingKeyboardFocus.value = true
  action()
  // A key pressed at a bound changes nothing, so the watcher below never
  // consumes the request. Drop it after this flush, or the next month button
  // press would pull focus from the button into the grid.
  void nextTick(() => {
    pendingKeyboardFocus.value = false
  })
}

function handleKeydown(event: KeyboardEvent) {
  // Alt, Control and Meta combinations are browser and system shortcuts.
  if (
    context.disabled.value ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return
  }
  const rtl = resolveTextDirection(element.value) === 'rtl'
  const key = event.key
  const shift = event.shiftKey

  if (key === 'ArrowRight') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusNextDay(rtl)
    })
    return
  }
  if (key === 'ArrowLeft') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusNextDay(!rtl)
    })
    return
  }
  if (key === 'ArrowDown') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusNextWeek(false)
    })
    return
  }
  if (key === 'ArrowUp') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusNextWeek(true)
    })
    return
  }
  if (key === 'Home') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusWeekBoundary(false)
    })
    return
  }
  if (key === 'End') {
    event.preventDefault()
    moveKeyboardFocus(() => {
      context.focusWeekBoundary(true)
    })
    return
  }
  if (key === 'PageDown') {
    event.preventDefault()
    if (shift) {
      moveKeyboardFocus(() => {
        context.focusNextYear(false)
      })
    } else {
      moveKeyboardFocus(() => {
        context.focusNextMonth(false)
      })
    }
    return
  }
  if (key === 'PageUp') {
    event.preventDefault()
    if (shift) {
      moveKeyboardFocus(() => {
        context.focusNextYear(true)
      })
    } else {
      moveKeyboardFocus(() => {
        context.focusNextMonth(true)
      })
    }
  }
}

function syncTabStops() {
  const grid = element.value
  if (grid) {
    context.syncFocusedTabStops(grid)
    context.setGridElement(grid)
  }
}

/**
 * Pressing a date of the next or previous month focuses it, which shows its
 * month, and that replaces the pressed cell. Read before the new month renders.
 */
let hadFocus = false
watch(
  () => context.visibleMonth.value.toString(),
  () => {
    hadFocus = element.value?.contains(document.activeElement) ?? false
  },
)

watch(
  () =>
    [
      context.focusedDate.value.toString(),
      context.visibleMonth.value.toString(),
      context.disabled.value,
    ] as const,
  () => {
    syncTabStops()
    const lostFocus = hadFocus && document.activeElement === document.body
    hadFocus = false
    if (pendingKeyboardFocus.value || lostFocus) {
      pendingKeyboardFocus.value = false
      // This post-flush callback runs after a new month has rendered. Focus it
      // now, not in a later frame: the old cell is gone, so until then focus is
      // on the body, where the next key of a fast repeat scrolls the page.
      focusRovingTabStop()
    }
  },
  { flush: 'post' },
)

onMounted(() => {
  const grid = element.value
  if (grid) {
    grid.addEventListener('keydown', handleKeydown)
    context.setGridElement(grid)
    syncTabStops()
  }
})

onUnmounted(() => {
  const grid = element.value
  if (grid) {
    grid.removeEventListener('keydown', handleKeydown)
  }
  context.setGridElement(null)
})

defineExpose<GhostCalendarPartExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    const grid = element.value
    if (!grid) {
      return
    }
    const tabStop = grid.querySelector<HTMLElement>(
      '[data-ghost-calendar-date][tabindex="0"]',
    )
    ;(tabStop ?? grid).focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="gridAttrs">
    <div class="ghost-calendar-weekdays" role="row">
      <span
        v-for="(label, index) in context.weekdayLabels.value"
        :key="`weekday-${index}`"
        class="ghost-calendar-weekday"
        role="columnheader"
        >{{ label }}</span
      >
    </div>
    <div
      v-for="(week, rowIndex) in context.weekRows.value"
      :key="`week-${rowIndex}`"
      class="ghost-calendar-week"
      role="row"
    >
      <template v-if="$slots['cell']">
        <GhostCalendarCell
          v-for="date in week"
          :key="date.toString()"
          :date="date"
        >
          <template #default="slotProps">
            <slot name="cell" v-bind="slotProps" />
          </template>
        </GhostCalendarCell>
      </template>
      <template v-else-if="$slots['default']">
        <slot />
      </template>
      <template v-else>
        <GhostCalendarCell
          v-for="date in week"
          :key="date.toString()"
          :date="date"
        />
      </template>
    </div>
  </component>
</template>
