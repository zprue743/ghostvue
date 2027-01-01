<script setup lang="ts">
import { computed } from 'vue'

import { useGanttContext } from './gantt-context'
import { rangeDays } from './gantt-model'
import type { GhostHostAttributes } from './ghost-host-attributes'

/*
 * The one scroll surface of the chart, for the table and the timeline together, so
 * that rows and bars cannot come apart. Nothing copies a scroll position
 * (docs/plans/planning-timeline.md#scrolling).
 *
 * The body inside it is as wide as both. A sticky element stays only as long as
 * its container is in view, so the table needs one that is not just as wide as the
 * screen.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<{
  /** `GhostGanttTable`, and what the chart should show beside it. */
  default?(): unknown
}>()

const { gantt, split, treegridAttrs, viewListeners } =
  useGanttContext('GhostGanttView')

/* The name of the chart, which the table has too. */
const name = computed(() => ({
  label: treegridAttrs.value['aria-label'] as string | undefined,
  labelledby: treegridAttrs.value['aria-labelledby'] as string | undefined,
}))

/* Inherited by the table, the divider and the timeline. */
const viewStyle = computed(() => ({
  '--ghost-gantt-range-days': String(rangeDays(gantt.range.value)),
  '--ghost-gantt-split':
    split.split.value === undefined ? undefined : String(split.split.value),
}))
</script>

<template>
  <!-- Firefox makes an element that scrolls a Tab stop. The rows are the stop. -->
  <div
    :ref="gantt.viewRef"
    v-bind="viewListeners"
    role="region"
    tabindex="-1"
    data-part="view"
    :aria-label="name.label"
    :aria-labelledby="name.labelledby"
    :style="viewStyle"
    @pointerover="gantt.onViewPointerover"
    @pointerleave="gantt.onViewPointerleave"
    @mousedown="gantt.onViewMousedown"
    @focusin="gantt.onViewFocus"
    @focusout="gantt.onViewFocusout"
    @keyup="gantt.onViewFocus"
    @keydown="gantt.axis.onKeydown"
  >
    <div data-part="body">
      <slot />
    </div>
  </div>
</template>
