<script setup lang="ts">
import {
  flag,
  GanttDrawing,
  position,
  PRESS_THROUGH,
  useGanttContext,
} from './gantt-context'
import type { GanttTask, GhostGanttBarsSlots } from './ghost-gantt'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { GESTURE_STYLE } from './use-gantt-controller'

/*
 * A lane for each mounted row, with its bar, baseline and handles. Lanes have the
 * states and the `taskAttrs` of their rows, so that CSS for a bar can start there.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<GhostGanttBarsSlots>()

const { gantt, hooks, rowAttrs } = useGanttContext('GhostGanttBars')

/*
 * Listeners of a bar or milestone that can be dragged. Others get none, so
 * touch over them stays passive. The body's press is a move; an edge's
 * press stops before it reaches the body.
 */
function gestureListeners(task: GanttTask): Record<string, unknown> {
  if (!gantt.canDrag(task)) return {}
  return {
    pointerdown: (event: PointerEvent) => {
      gantt.onGesturePointerDown(task.id, 'move', event)
    },
    touchmove: gantt.onGestureTouchMove,
    contextmenu: gantt.onGestureContextMenu,
  }
}
</script>

<template>
  <div data-part="bars">
    <template
      v-for="{ key, entry, size } in gantt.mountedRows.value"
      :key="key"
    >
      <div
        v-if="entry"
        v-bind="rowAttrs.get(entry.id)"
        :ref="gantt.laneRef(entry.id)"
        data-part="lane"
        :style="
          gantt.canDraw(entry.task)
            ? gantt.getGestureStyle(entry.task)
            : undefined
        "
        v-on="gantt.canDraw(entry.task) ? gestureListeners(entry.task) : {}"
      >
        <template v-for="(hook, nth) in hooks" :key="nth">
          <GanttDrawing v-if="hook.lane" :draw="() => hook.lane?.(entry)" />
        </template>
        <template
          v-for="baseline in [gantt.getBaselineBar(entry.task)]"
          :key="baseline?.kind ?? 'none'"
        >
          <span
            v-if="baseline"
            data-part="baseline"
            :data-kind="baseline.kind"
            :data-clipped-start="
              flag(baseline.kind === 'span' && baseline.clippedStart)
            "
            :data-clipped-finish="
              flag(baseline.kind === 'span' && baseline.clippedFinish)
            "
            :style="[
              position(
                baseline.offset,
                baseline.kind === 'span' ? baseline.days : undefined,
              ),
              PRESS_THROUGH,
            ]"
          />
        </template>
        <template
          v-for="bar in [gantt.getBar(entry.task)]"
          :key="bar?.kind ?? 'none'"
        >
          <span
            v-if="bar?.kind === 'span'"
            :ref="gantt.barRef(entry.id)"
            data-part="bar"
            data-kind="span"
            :data-clipped-start="flag(bar.clippedStart)"
            :data-clipped-finish="flag(bar.clippedFinish)"
            :data-editable="flag(gantt.canEditDates(entry.task))"
            :data-state="
              gantt.isPreviewing(entry.id) ? 'previewing' : undefined
            "
            :style="[
              position(bar.offset, bar.days),
              gantt.getGestureStyle(entry.task),
            ]"
            v-on="gestureListeners(entry.task)"
          >
            <span
              v-if="gantt.getProgressFill(entry.task, bar) > 0"
              data-part="progress"
              :style="[
                {
                  '--ghost-gantt-progress': String(
                    gantt.getProgressFill(entry.task, bar),
                  ),
                },
                PRESS_THROUGH,
              ]"
            />
            <span
              v-if="
                gantt.getGestureTargets(entry.task).start && !bar.clippedStart
              "
              data-part="start-edge"
              @pointerdown="
                gantt.onGesturePointerDown(entry.id, 'change-start', $event)
              "
            />
            <slot name="bar" v-bind="gantt.getSlotProps(entry)" />
            <span
              v-if="
                gantt.getGestureTargets(entry.task).finish && !bar.clippedFinish
              "
              data-part="finish-edge"
              @pointerdown="
                gantt.onGesturePointerDown(entry.id, 'change-finish', $event)
              "
            />
          </span>
          <span
            v-else-if="bar?.kind === 'milestone'"
            :ref="gantt.barRef(entry.id)"
            data-part="milestone"
            data-kind="milestone"
            :data-editable="flag(gantt.canEditDates(entry.task))"
            :data-state="
              gantt.isPreviewing(entry.id) ? 'previewing' : undefined
            "
            :style="[position(bar.offset), gantt.getGestureStyle(entry.task)]"
            v-on="gestureListeners(entry.task)"
          >
            <slot name="bar" v-bind="gantt.getSlotProps(entry)" />
          </span>
          <!-- Beside the bar, not in it: a press here never moves the task. -->
          <template v-if="bar">
            <span
              v-for="edge in gantt.getLinkEdges(entry.task, bar)"
              :key="edge"
              :data-part="`link-${edge}`"
              :data-kind="bar.kind"
              :style="[
                position(
                  bar.offset,
                  bar.kind === 'span' ? bar.days : undefined,
                ),
                GESTURE_STYLE,
              ]"
              @pointerdown="gantt.onLinkPointerDown(entry.id, edge, $event)"
              @touchmove="gantt.onGestureTouchMove"
              @contextmenu="gantt.onGestureContextMenu"
            />
          </template>
        </template>
      </div>
      <div v-else data-virtual-spacer :style="{ blockSize: `${size}px` }" />
    </template>
  </div>
</template>
