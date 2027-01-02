<script
  setup
  lang="ts"
  generic="TEvent extends SchedulerEvent = SchedulerEvent"
>
import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import { computed, inject, onMounted } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostSchedulerRowsSlots } from './ghost-scheduler-rows'
import { useSchedulerContext } from './scheduler-context'
import { schedulerRowsKey } from './scheduler-rows-state'
import SchedulerRowsGrid from './SchedulerRowsGrid.vue'

/*
 * One view of a GhostSchedulerRoot: a row for each of its `resources`, and time
 * from left to right (docs/components/scheduler-spec.md#scheduler-0-12-rows). It
 * shows nothing without `useGhostSchedulerRows` in the features of the root, or
 * without `resources`. Attributes go to its scroll surface.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<GhostSchedulerRowsSlots<TEvent>>()

const scheduler = useSchedulerContext('GhostSchedulerRows')
const state = inject(schedulerRowsKey, null)
const isUsable = computed(
  () => state !== null && scheduler.resources.value !== undefined,
)

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    if (!isUsable.value) {
      scheduler.warnOnce('rows', () => {
        logGhostCode('GHOST322', {
          component: 'GhostSchedulerRows',
          effect: 'shows nothing',
        })
      })
    }
  })
}
</script>

<template>
  <!-- The slots are props there, so scrolling does not render each row again. -->
  <SchedulerRowsGrid
    v-if="state && isUsable"
    :state="state"
    :event-slot="$slots['event']"
    :resource-slot="$slots['resource']"
    :all-day-slot="$slots['allDayEvent']"
  >
    <slot name="empty" />
  </SchedulerRowsGrid>
</template>
