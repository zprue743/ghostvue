<script setup lang="ts">
import { computed } from 'vue'

import { flag, PRESS_THROUGH, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'

/* The lines between linked tasks, and the one that is being drawn. */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const { gantt, hooks } = useGanttContext('GhostGanttLinks')

/* A link that is not answered yet. */
const pendingLinks = computed(
  () =>
    new Set(
      gantt.requests.pending.value?.changes.map((change) =>
        change.kind === 'add-dependency' ? change.dependency.id : undefined,
      ),
    ),
)
</script>

<template>
  <div data-part="links" :style="PRESS_THROUGH">
    <span
      v-for="connector in gantt.mountedConnectors.value"
      :key="connector.dependency.id"
      v-bind="
        Object.assign(
          {},
          ...hooks.map((hook) => hook.linkAttrs?.(connector.dependency)),
        )
      "
      data-part="connector"
      :data-type="connector.dependency.type"
      :data-gantt-pending="flag(pendingLinks.has(connector.dependency.id))"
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
