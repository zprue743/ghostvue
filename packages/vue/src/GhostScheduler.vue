<script setup lang="ts" generic="TEvent extends SchedulerEvent">
import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import type { ZonedDateTime } from '@internationalized/date'
import { computed, useTemplateRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostSchedulerEmits,
  GhostSchedulerProps,
  GhostSchedulerRootProps,
  GhostSchedulerSlots,
  SchedulerChange,
  SchedulerExposed,
  SchedulerView,
} from './ghost-scheduler'
import GhostSchedulerAgenda from './GhostSchedulerAgenda.vue'
import GhostSchedulerDays from './GhostSchedulerDays.vue'
import GhostSchedulerEditor from './GhostSchedulerEditor.vue'
import GhostSchedulerRoot from './GhostSchedulerRoot.vue'
import GhostSchedulerTimeline from './GhostSchedulerTimeline.vue'
import { findRowsView } from './scheduler-context'

/*
 * Headless GhostScheduler (docs/components/scheduler-spec.md). App-owned,
 * timed events render in a timeline (a `grid` on an elapsed-time axis, spec
 * S2, S9), in the same grid with a column for each day on a shared clock axis
 * (spec S23), or in a compact agenda (headed days of lists in a named region),
 * in one labeled display zone. Editable events offer a Reschedule action that
 * opens a modal editor; Save calls `requestReschedule` once and the
 * application answers with an outcome (spec S4). The scheduler never writes
 * `events`.
 *
 * It is the ready-made arrangement of its parts, and has no behavior of its
 * own: what an application can do with GhostScheduler, it can do with
 * GhostSchedulerRoot, one view and an editor.
 */
const props = withDefaults(
  defineProps<
    GhostSchedulerProps<TEvent> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    view: 'timeline',
    // Those of the root, repeated because the API tables read them here.
    allDayEvents: () => [],
    features: () => [],
    headingLevel: 3,
    reassignable: false,
    resizable: false,
    selectionMode: 'single',
    shadedIntervals: () => [],
    snapMinutes: 15,
  },
)

const emit = defineEmits<GhostSchedulerEmits>()

defineSlots<GhostSchedulerSlots<TEvent>>()

const root = useTemplateRef<SchedulerExposed>('root')

// Read once, as the root does with its features.
const rowsView = findRowsView(props.features)
/* Rows that can't be shown are the agenda, so nobody gets an empty page. */
const toShown = (view: SchedulerView) =>
  view === 'rows' && !(rowsView && props.resources && props.eventResource)
    ? 'agenda'
    : view
const shownView = computed(() => toShown(props.view))

const rootProps = computed(() => {
  const { view, ...rest } = props
  // The root writes the view on its element; see `rootAttrs` there.
  return {
    ...rest,
    'data-view': toShown(view),
  } as GhostSchedulerRootProps<TEvent>
})

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.view !== shownView.value,
    (isMissing) => {
      if (isMissing) {
        logGhostCode('GHOST322', {
          component: 'GhostScheduler',
          effect: 'shows the agenda',
        })
      }
    },
    { immediate: true },
  )
}

defineExpose<SchedulerExposed>({
  focusEvent: (id) => root.value?.focusEvent(id) ?? false,
  openReschedule: (id) => root.value?.openReschedule(id) ?? false,
  scrollToTime: (instant: ZonedDateTime) =>
    root.value?.scrollToTime(instant) ?? false,
  announce: (message) => root.value?.announce(message),
  request: async (id, change: SchedulerChange) =>
    (await root.value?.request(id, change)) ?? { status: 'canceled' },
})
</script>

<template>
  <GhostSchedulerRoot
    ref="root"
    v-bind="rootProps"
    @update:selected-events="emit('update:selectedEvents', $event)"
  >
    <!-- @vue-generic {TEvent} -->
    <GhostSchedulerTimeline v-if="shownView === 'timeline'">
      <template v-if="$slots['event']" #event="event">
        <slot name="event" v-bind="event" />
      </template>
      <template v-if="$slots['allDayEvent']" #allDayEvent="event">
        <slot name="allDayEvent" v-bind="event" />
      </template>
      <template v-if="$slots['resource']" #resource="heading">
        <slot name="resource" v-bind="heading" />
      </template>
      <template v-if="$slots['empty']" #empty>
        <slot name="empty" />
      </template>
    </GhostSchedulerTimeline>
    <!-- @vue-generic {TEvent} -->
    <GhostSchedulerDays v-else-if="shownView === 'days'">
      <template v-if="$slots['event']" #event="event">
        <slot name="event" v-bind="event" />
      </template>
      <template v-if="$slots['allDayEvent']" #allDayEvent="event">
        <slot name="allDayEvent" v-bind="event" />
      </template>
      <template v-if="$slots['empty']" #empty>
        <slot name="empty" />
      </template>
    </GhostSchedulerDays>
    <component :is="rowsView" v-else-if="shownView === 'rows'">
      <template v-if="$slots['event']" #event="event">
        <slot name="event" v-bind="event" />
      </template>
      <template v-if="$slots['allDayEvent']" #allDayEvent="event">
        <slot name="allDayEvent" v-bind="event" />
      </template>
      <template v-if="$slots['resource']" #resource="heading">
        <slot name="resource" v-bind="heading" />
      </template>
      <template v-if="$slots['empty']" #empty>
        <slot name="empty" />
      </template>
    </component>
    <!-- @vue-generic {TEvent} -->
    <GhostSchedulerAgenda v-else>
      <template v-if="$slots['event']" #event="event">
        <slot name="event" v-bind="event" />
      </template>
      <template v-if="$slots['allDayEvent']" #allDayEvent="event">
        <slot name="allDayEvent" v-bind="event" />
      </template>
      <template v-if="$slots['emptyDay']" #emptyDay="day">
        <slot name="emptyDay" v-bind="day" />
      </template>
      <template v-if="$slots['empty']" #empty>
        <slot name="empty" />
      </template>
    </GhostSchedulerAgenda>
    <GhostSchedulerEditor />
  </GhostSchedulerRoot>
</template>
