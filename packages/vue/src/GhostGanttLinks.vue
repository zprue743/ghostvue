<script setup lang="ts">
import { PRESS_THROUGH, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'

/* The lines between linked tasks, and the one that is being drawn. */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const { gantt } = useGanttContext('GhostGanttLinks')
</script>

<template>
  <div data-part="links" :style="PRESS_THROUGH">
    <span
      v-for="connector in gantt.mountedConnectors.value"
      :key="connector.dependency.id"
      data-part="connector"
      :data-type="connector.dependency.type"
      :style="{
        '--ghost-gantt-from-day': String(connector.fromDay),
        '--ghost-gantt-from-row': String(connector.fromRow),
        '--ghost-gantt-to-day': String(connector.toDay),
        '--ghost-gantt-to-row': String(connector.toRow),
      }"
    />
    <span
      v-if="gantt.linkStart.value"
      :ref="gantt.linkRef"
      data-part="link-preview"
      :style="{
        '--ghost-gantt-from-day': String(gantt.linkStart.value.day),
        '--ghost-gantt-from-row': String(gantt.linkStart.value.row),
      }"
    />
  </div>
</template>
