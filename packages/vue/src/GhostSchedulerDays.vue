<script
  setup
  lang="ts"
  generic="TEvent extends SchedulerEvent = SchedulerEvent"
>
import type { SchedulerEvent } from '@ghostvue/core/scheduler'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostSchedulerDaysSlots } from './ghost-scheduler'
import { dayColumns } from './scheduler-days'
import SchedulerGrid from './SchedulerGrid.vue'

/*
 * One view of a GhostSchedulerRoot: a column for each local date, over one
 * clock axis. Attributes go to its scroll surface.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<GhostSchedulerDaysSlots<TEvent>>()
</script>

<template>
  <!-- @vue-generic {TEvent} -->
  <SchedulerGrid part="GhostSchedulerDays" :days="dayColumns">
    <template v-if="$slots['event']" #event="event">
      <slot name="event" v-bind="event" />
    </template>
    <template v-if="$slots['allDayEvent']" #allDayEvent="event">
      <slot name="allDayEvent" v-bind="event" />
    </template>
    <template v-if="$slots['empty']" #empty><slot name="empty" /></template>
  </SchedulerGrid>
</template>
