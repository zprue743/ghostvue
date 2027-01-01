<script
  setup
  lang="ts"
  generic="TEvent extends SchedulerEvent = SchedulerEvent"
>
import type { SchedulerEvent } from '@ghostvue/core/scheduler'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostSchedulerTimelineSlots } from './ghost-scheduler'
import SchedulerGrid from './SchedulerGrid.vue'

/*
 * One view of a GhostSchedulerRoot: a column of elapsed time, or a column for
 * each of its `resources` over the same time axis. Attributes go to its scroll
 * surface.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<GhostSchedulerTimelineSlots<TEvent>>()
</script>

<template>
  <!-- @vue-generic {TEvent} -->
  <SchedulerGrid part="GhostSchedulerTimeline">
    <template v-if="$slots['event']" #event="event">
      <slot name="event" v-bind="event" />
    </template>
    <template v-if="$slots['allDayEvent']" #allDayEvent="event">
      <slot name="allDayEvent" v-bind="event" />
    </template>
    <template v-if="$slots['resource']" #resource="heading">
      <slot name="resource" v-bind="heading" />
    </template>
    <template v-if="$slots['empty']" #empty><slot name="empty" /></template>
  </SchedulerGrid>
</template>
