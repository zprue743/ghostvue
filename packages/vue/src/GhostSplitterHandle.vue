<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import {
  ghostSplitterContextKey,
  type GhostSplitterExposed,
  type GhostSplitterHandleProps,
} from './ghost-splitter'
import { clamp, roundSplitterSize } from './splitter-layout'
import { resolveTextDirection } from './text-direction'

defineProps</* @vue-ignore */ GhostSplitterHandleProps>()

defineSlots<{
  /** Decoration only, such as a grip. It must hold no controls. */
  default?(): unknown
}>()

const injected = inject(ghostSplitterContextKey)
if (!injected) {
  throw new Error('GhostSplitterHandle must be used inside GhostSplitter')
}
const context = injected
const { orientation, primary, disabled, isCollapsed, isDragging, limits } =
  context

const element = useTemplateRef<HTMLElement>('element')

const isHorizontal = computed(() => orientation.value === 'horizontal')
const values = computed(() => {
  const { now, min, max } = limits.value
  return {
    now: isCollapsed.value ? 0 : Math.round(now),
    min: context.isCollapsible.value ? 0 : Math.round(min),
    max: Math.round(max),
  }
})

/** 1 when moving right, or down, makes the primary panel larger. */
function getSign(): 1 | -1 {
  const isReversed =
    isHorizontal.value && resolveTextDirection(context.root.value) === 'rtl'
  return isReversed === (primary.value === 'start') ? -1 : 1
}

function handleKeydown(event: KeyboardEvent): void {
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    disabled.value ||
    isDragging.value
  ) {
    return
  }
  const { key } = event
  const collapsed = isCollapsed.value
  const isBack = key === (isHorizontal.value ? 'ArrowLeft' : 'ArrowUp')
  const isForward = key === (isHorizontal.value ? 'ArrowRight' : 'ArrowDown')
  let next: { size?: number; collapsed?: boolean }

  context.measure()
  const { now, min, max } = limits.value
  if (key === 'Enter') {
    if (!context.isCollapsible.value) return
    next = { collapsed: !collapsed }
  } else if (key === 'Home') {
    next = { size: min, collapsed: false }
  } else if (key === 'End') {
    next = { size: max, collapsed: false }
  } else if (isBack || isForward) {
    const change = context.step.value * getSign() * (isForward ? 1 : -1)
    if (!collapsed) next = { size: clamp(now + change, min, max) }
    else if (change > 0) next = { size: min, collapsed: false }
    else next = {}
  } else {
    return
  }
  event.preventDefault()

  // Compared with what is drawn: at a limit a key does nothing, also when the
  // model is beyond that limit.
  const isResized =
    next.size !== undefined && (collapsed || Math.abs(next.size - now) > 0.01)
  const isToggled = (next.collapsed ?? collapsed) !== collapsed
  if (!isResized && !isToggled) return
  context.snapshot()
  context.set({
    ...(isResized && next.size !== undefined
      ? { size: roundSplitterSize(next.size, limits.value) }
      : {}),
    ...(isToggled ? { collapsed: !collapsed } : {}),
  })
  context.commit()
}

/** Ends the drag that is running. `true` keeps the result. */
let stopDrag: ((keep: boolean) => void) | undefined

function cancelDrag(): void {
  stopDrag?.(false)
}

function handlePointerdown(event: PointerEvent): void {
  const target = element.value
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    !event.isPrimary ||
    disabled.value ||
    stopDrag ||
    !target
  ) {
    return
  }
  const { pointerId } = event
  const view = target.ownerDocument.defaultView ?? window
  const read = (pointer: PointerEvent): number =>
    isHorizontal.value ? pointer.clientX : pointer.clientY
  const total = context.measure()
  if (total === 0) return
  const sign = getSign()
  const origin = read(event)
  // From what is drawn, so the handle does not jump.
  const start = isCollapsed.value ? 0 : limits.value.now
  const startSize = context.size.value
  const restore = context.snapshot()
  let position = origin
  let hasMoved = false
  let frame = 0

  const apply = (): void => {
    frame = 0
    const size = start + ((position - origin) / total) * 100 * sign
    const { min } = limits.value
    if (context.isCollapsible.value && (size <= 0 || size < min / 2)) {
      context.set({ collapsed: true })
    } else {
      context.set({
        size: roundSplitterSize(size, limits.value),
        collapsed: false,
      })
    }
  }

  const handleMove = (move: PointerEvent): void => {
    if (move.pointerId !== pointerId) return
    position = read(move)
    if (position === origin && !hasMoved) return
    hasMoved = true
    // One size per frame.
    frame ||= view.requestAnimationFrame(apply)
  }
  const handleUp = (up: PointerEvent): void => {
    if (up.pointerId !== pointerId) return
    handleMove(up)
    stopDrag?.(true)
  }
  const handleLost = (lost: PointerEvent): void => {
    if (lost.pointerId === pointerId) cancelDrag()
  }
  const handleOtherPointer = (other: PointerEvent): void => {
    if (other.pointerId !== pointerId) cancelDrag()
  }
  const handleEscape = (press: KeyboardEvent): void => {
    if (press.key !== 'Escape') return
    // The key belongs to the drag, not to a dialog around the splitter.
    press.preventDefault()
    press.stopImmediatePropagation()
    cancelDrag()
  }

  stopDrag = (keep) => {
    stopDrag = undefined
    if (frame) view.cancelAnimationFrame(frame)
    target.removeEventListener('pointermove', handleMove)
    target.removeEventListener('pointerup', handleUp)
    target.removeEventListener('pointercancel', handleLost)
    target.removeEventListener('lostpointercapture', handleLost)
    view.removeEventListener('pointerdown', handleOtherPointer, true)
    view.removeEventListener('keydown', handleEscape, true)
    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId)
    }
    isDragging.value = false
    if (!hasMoved) return
    if (!keep) {
      restore()
      return
    }
    apply()
    // On the way to the edge the size shrank to its minimum.
    context.commit(startSize)
  }

  target.addEventListener('pointermove', handleMove)
  target.addEventListener('pointerup', handleUp)
  target.addEventListener('pointercancel', handleLost)
  target.addEventListener('lostpointercapture', handleLost)
  view.addEventListener('pointerdown', handleOtherPointer, true)
  // On the window and first, before any handler of a dialog.
  view.addEventListener('keydown', handleEscape, true)
  // Also over an iframe, which would otherwise take the pointer.
  target.setPointerCapture(pointerId)
  isDragging.value = true
}

/** Keeps the press from selecting text, which also stops the focus it gives. */
function handleMousedown(event: MouseEvent): void {
  if (event.button !== 0 || disabled.value) return
  event.preventDefault()
  element.value?.focus({ preventScroll: true })
}

watch([disabled, orientation, primary], cancelDrag, { flush: 'sync' })

onMounted(() => {
  context.handle.value = element.value
  context.measure()
})

onBeforeUnmount(() => {
  cancelDrag()
  // A replacement handle may already have registered.
  if (context.handle.value === element.value) context.handle.value = null
})

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    // A parent may add the name from its own mounted hook.
    await nextTick()
    const target = element.value
    if (
      target &&
      !['aria-label', 'aria-labelledby', 'title'].some((name) =>
        target.getAttribute(name)?.trim(),
      )
    ) {
      logGhostCode('GHOST218', {})
    }
  })
}

defineExpose<GhostSplitterExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <div
    ref="element"
    class="ghost-splitter-handle"
    data-part="handle"
    role="separator"
    :tabindex="disabled ? undefined : 0"
    :aria-controls="context.panelIds[primary].value"
    :aria-orientation="isHorizontal ? 'vertical' : 'horizontal'"
    :aria-valuenow="values.now"
    :aria-valuemin="values.min"
    :aria-valuemax="values.max"
    :aria-disabled="disabled || undefined"
    :data-orientation="orientation"
    :data-dragging="isDragging ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :style="{ flex: 'none', touchAction: 'none', userSelect: 'none' }"
    @keydown="handleKeydown"
    @pointerdown="handlePointerdown"
    @mousedown="handleMousedown"
  >
    <slot />
  </div>
</template>
