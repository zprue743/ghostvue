<script setup lang="ts">
import { flag, position, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'

/*
 * The days beside the table: their header, and the plot with everything that is
 * drawn on them. Hidden from assistive technology as a whole, because the table
 * says all of it.
 *
 * Layout is left to CSS: bars, markers, links and labels carry whole days as
 * custom properties (`--ghost-gantt-offset`, `--ghost-gantt-days`, …) that a
 * stylesheet multiplies by `--ghost-gantt-day-width`, so the markup contains no
 * measured pixels and is the same on the server and the client.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<{
  /** What is drawn on the days: `GhostGanttGrid`, `GhostGanttLinks`, `GhostGanttBars`. */
  default?(): unknown
}>()

const { gantt, props, split } = useGanttContext('GhostGanttTimeline')
</script>

<template>
  <div
    v-if="gantt.hasTimeline.value && split.only.value !== 'table'"
    aria-hidden="true"
    data-part="timeline"
    :data-gantt-link-handles="flag(props.startDependency !== undefined)"
    :style="{ '--ghost-gantt-rows': String(gantt.visibleRows.value.length) }"
  >
    <div data-part="header">
      <span
        v-for="unit in gantt.units.value.upper"
        :key="unit.offset"
        data-gantt-month
        :style="position(unit.offset, unit.days)"
        >{{ unit.label }}</span
      >
      <span
        v-for="unit in gantt.units.value.lower"
        :key="unit.offset"
        data-gantt-day
        :style="position(unit.offset, unit.days)"
        >{{ unit.label }}</span
      >
    </div>
    <!-- As wide as the days of the range: what is in it is measured against it. -->
    <div :ref="gantt.plotRef" data-part="plot">
      <slot />
    </div>
  </div>
</template>
