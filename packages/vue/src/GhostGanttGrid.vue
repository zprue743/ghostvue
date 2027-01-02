<script setup lang="ts">
import { computed } from 'vue'

import { position, PRESS_THROUGH, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'

/* Days off, the lines of longer units, and today. CSS draws the lines of days. */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const { gantt, props } = useGanttContext('GhostGanttGrid')

const todayOffset = computed(() => {
  const today = props.today
  if (!today || !gantt.hasTimeline.value) return undefined
  if (
    today.compare(gantt.range.value.start) < 0 ||
    today.compare(gantt.range.value.finish) > 0
  ) {
    return undefined
  }
  return today.compare(gantt.range.value.start)
})

/* A day has its line from CSS. Longer units differ in length. */
const unitLines = computed(() =>
  props.timeScale === 'day' ? [] : gantt.units.value.lower,
)
</script>

<template>
  <div data-part="grid" :style="PRESS_THROUGH">
    <span
      v-for="run in gantt.shadedDays.value"
      :key="run.offset"
      data-part="non-working"
      :style="position(run.offset, run.days)"
    />
    <span
      v-for="unit in unitLines"
      :key="unit.offset"
      data-part="unit-line"
      :style="position(unit.offset)"
    />
    <span
      v-if="todayOffset !== undefined"
      data-part="today"
      :style="position(todayOffset, 1)"
    />
  </div>
</template>
