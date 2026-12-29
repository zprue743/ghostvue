<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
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
import { startHandleDrag } from './handle-drag'
import { clamp, roundSplitterSize } from './splitter-layout'
import { resolveTextDirection } from './text-direction'

defineOptions({ inheritAttrs: false })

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
const {
  orientation,
  primary,
  disabled,
  isUnsplit,
  isCollapsed,
  isDragging,
  limits,
} = context

const element = useTemplateRef<HTMLElement>('element')

/*
 * Hidden and not removed while unsplit. When the handle had focus, Tab then goes
 * on from its place. Safari starts at the first panel for an element that is gone.
 */
const noBox = { style: { display: 'none' } }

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
    // Safari leaves focus on the hidden handle.
    isUnsplit.value ||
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
  const total = context.measure()
  if (total === 0) return
  const sign = getSign()
  // From what is drawn, so the handle does not jump.
  const start = isCollapsed.value ? 0 : limits.value.now
  const startSize = context.size.value
  const restore = context.snapshot()

  stopDrag = startHandleDrag(
    event,
    target,
    isHorizontal.value,
    (distance) => {
      const size = start + (distance / total) * 100 * sign
      const { min } = limits.value
      if (context.isCollapsible.value && (size <= 0 || size < min / 2)) {
        context.set({ collapsed: true })
      } else {
        context.set({
          size: roundSplitterSize(size, limits.value),
          collapsed: false,
        })
      }
    },
    (isKept) => {
      stopDrag = undefined
      isDragging.value = false
      // On the way to the edge the size shrank to its minimum.
      if (isKept) context.commit(startSize)
      else restore()
    },
  )
  isDragging.value = true
}

/** Keeps the press from selecting text, which also stops the focus it gives. */
function handleMousedown(event: MouseEvent): void {
  if (event.button !== 0 || disabled.value) return
  event.preventDefault()
  element.value?.focus({ preventScroll: true })
}

watch([disabled, orientation, primary, isUnsplit], cancelDrag, {
  flush: 'sync',
})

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
    v-bind="isUnsplit ? mergeProps($attrs, noBox) : $attrs"
    @keydown="handleKeydown"
    @pointerdown="handlePointerdown"
    @mousedown="handleMousedown"
  >
    <slot />
  </div>
</template>
