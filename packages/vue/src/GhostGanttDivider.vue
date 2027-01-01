<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef } from 'vue'

import { flag, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { startHandleDrag } from './handle-drag'

/*
 * Moves the border between the table and the timeline, from one end to the other
 * (docs/components/gantt-spec.md#gantt-0-12-divider). The semantics are those of
 * GhostSplitterHandle. Its two panels cannot be used here: they would be two
 * elements that scroll, and the rows would come apart from their bars.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const { gantt, split, tableId } = useGanttContext('GhostGanttDivider')
const text = gantt.messages

/** Closer to an end than this, in pixels, the other side is of no use. */
const SNAP = 48
/** For an arrow key, in percent. */
const STEP = 5

const element = useTemplateRef<HTMLElement>('element')
const isDragging = shallowRef(false)

/* The same before and after hydration. The page then says what it really is. */
const value = computed(() => Math.round(split.current()))
const valueText = computed(() =>
  split.only.value === 'chart'
    ? text.value.splitOnlyChart
    : split.only.value === 'table'
      ? text.value.splitOnlyTable
      : undefined,
)

const getSign = () => (gantt.readDirection() === 'rtl' ? -1 : 1)

function handleKeydown(event: KeyboardEvent): void {
  const { key } = event
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    isDragging.value
  ) {
    return
  }
  if (key === 'Enter') split.toggle()
  else if (key === 'Home' || key === 'End') {
    split.start()
    split.finish(key === 'Home' ? 0 : 100)
  } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const sign = key === 'ArrowRight' ? getSign() : -getSign()
    split.finish(split.start() + STEP * sign)
  } else return
  event.preventDefault()
}

/** Ends the drag that is running. `true` keeps the result. */
let stopDrag: ((keep: boolean) => void) | undefined

function handlePointerdown(event: PointerEvent): void {
  const width = gantt.viewElement.value?.clientWidth ?? 0
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    !event.isPrimary ||
    stopDrag ||
    !element.value ||
    width === 0
  ) {
    return
  }
  const sign = getSign()
  // From what is drawn, so the handle does not jump.
  const from = split.start()
  let next = from
  stopDrag = startHandleDrag(
    event,
    element.value,
    true,
    (distance) => {
      next = from + (distance / width) * 100 * sign
      split.set(next)
    },
    (isKept) => {
      stopDrag = undefined
      isDragging.value = false
      if (!isKept) split.cancel()
      else if ((next / 100) * width < SNAP) split.finish(0)
      else if (((100 - next) / 100) * width < SNAP) split.finish(100)
      else split.finish(next)
    },
  )
  isDragging.value = true
}

/** Keeps the press from selecting text, which also stops the focus it gives. */
function handleMousedown(event: MouseEvent): void {
  if (event.button !== 0) return
  event.preventDefault()
  element.value?.focus({ preventScroll: true })
}

onBeforeUnmount(() => {
  stopDrag?.(false)
})
</script>

<template>
  <div
    ref="element"
    role="separator"
    tabindex="0"
    data-part="divider"
    aria-orientation="vertical"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-controls="tableId"
    :aria-label="text.splitLabel"
    :aria-valuenow="value"
    :aria-valuetext="valueText"
    :data-dragging="flag(isDragging)"
    :style="{ touchAction: 'none', userSelect: 'none' }"
    @keydown="handleKeydown"
    @pointerdown="handlePointerdown"
    @mousedown="handleMousedown"
  />
</template>
