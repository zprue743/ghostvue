<script setup lang="ts">
import { useTemplateRef } from 'vue'

import GhostGanttBars from './GhostGanttBars.vue'
import GhostGanttDivider from './GhostGanttDivider.vue'
import GhostGanttEditor from './GhostGanttEditor.vue'
import GhostGanttGrid from './GhostGanttGrid.vue'
import GhostGanttLinks from './GhostGanttLinks.vue'
import GhostGanttRoot from './GhostGanttRoot.vue'
import GhostGanttTable from './GhostGanttTable.vue'
import GhostGanttTimeline from './GhostGanttTimeline.vue'
import GhostGanttView from './GhostGanttView.vue'
import type {
  GanttExposed,
  GhostGanttEmits,
  GhostGanttProps,
  GhostGanttSlots,
} from './ghost-gantt'
import type { GhostHostAttributes } from './ghost-host-attributes'

/*
 * The parts in their usual arrangement (docs/components/gantt-spec.md#gantt-0-12-parts).
 * It adds nothing of its own: an application can write the same from the exported
 * parts. The defaults are those of the root, repeated for the API tables.
 */
const props = withDefaults(
  defineProps<
    GhostGanttProps & /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    dependencies: () => [],
    columns: () => ['dependencies'],
    defaultExpanded: 'all',
    selectionMode: 'single',
    taskErrors: () => [],
    timeScale: 'day',
    features: () => [],
    calendars: () => [],
    resources: () => [],
    assignments: () => [],
    // A boolean that is left out would be `false`.
    linkHandles: undefined,
    minZoom: 0.2,
    maxZoom: 120,
    zoomable: true,
  },
)

const emit = defineEmits<GhostGanttEmits>()

const slots = defineSlots<GhostGanttSlots>()

const root = useTemplateRef<GanttExposed>('root')

defineExpose<GanttExposed>({
  focusTask: (id) => root.value?.focusTask(id) ?? false,
  announce: (message) => {
    root.value?.announce(message)
  },
  request: (action, changes) =>
    root.value?.request(action, changes) ??
    Promise.resolve({ status: 'canceled' }),
  zoomIn: () => root.value?.zoomIn(),
  zoomOut: () => root.value?.zoomOut(),
  zoomToFit: () => root.value?.zoomToFit(),
  scrollToDate: (date) => root.value?.scrollToDate(date),
})
</script>

<template>
  <GhostGanttRoot
    v-bind="props as GhostGanttProps"
    ref="root"
    @edit-request="emit('editRequest', $event)"
    @update:expanded="emit('update:expanded', $event)"
    @update:selected="emit('update:selected', $event)"
    @update:split="emit('update:split', $event)"
    @split-end="emit('splitEnd', $event)"
    @update:zoom="emit('update:zoom', $event)"
  >
    <GhostGanttView>
      <GhostGanttTable>
        <template v-if="slots.task" #task="row">
          <slot name="task" v-bind="row" />
        </template>
        <template v-if="slots.cell" #cell="cell">
          <slot name="cell" v-bind="cell" />
        </template>
        <template v-if="slots.empty" #empty>
          <slot name="empty" />
        </template>
      </GhostGanttTable>
      <GhostGanttDivider />
      <GhostGanttTimeline>
        <GhostGanttGrid />
        <GhostGanttLinks />
        <GhostGanttBars>
          <template v-if="slots.bar" #bar="row">
            <slot name="bar" v-bind="row" />
          </template>
        </GhostGanttBars>
      </GhostGanttTimeline>
    </GhostGanttView>
    <GhostGanttEditor />
  </GhostGanttRoot>
</template>
