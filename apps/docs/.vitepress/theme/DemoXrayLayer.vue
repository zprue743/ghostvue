<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import {
  type XrayBox,
  measureParts,
} from '../../../../packages/vue/src/xray-measure'

/**
 * Overlay that outlines and labels every `[data-part]` inside `target`. The
 * host mounts it only while X-ray is on (`v-if`), so observers exist only for
 * frames a reader has switched to X-ray. The host owns the fade of its own
 * canvas; this layer only draws.
 *
 * It must be rendered inside a positioned box that also contains `target`
 * (the DemoPreview canvas, the example page's app column): it fills that box
 * and measures parts relative to its own corner, so no layout assumption
 * about the target is needed.
 */
const props = defineProps<{
  /** Element whose `[data-part]` descendants are drawn. */
  target: HTMLElement | null
}>()

const layer = useTemplateRef<HTMLElement>('layer')
const boxes = ref<XrayBox[]>([])

/*
 * Every trigger coalesces into one measurement per frame: a data table can
 * fire hundreds of mutations for one sort, and a scroll fires every frame.
 */
let frame: number | undefined

/**
 * Whether anything in the demo is animating. CSS animations and transitions
 * that move a part through `transform` (an indeterminate progress bar, a
 * sliding indicator) fire no mutation or resize, and an infinite one never
 * fires `animationend`, so the layer re-measures every frame while one runs
 * and stops once they settle or X-ray unmounts.
 */
function isAnimating(target: HTMLElement): boolean {
  if (typeof target.getAnimations !== 'function') return false
  return target
    .getAnimations({ subtree: true })
    .some((animation) => animation.playState === 'running')
}

function measure(): void {
  frame = undefined
  if (!props.target || !layer.value) return
  boxes.value = measureParts(props.target, layer.value.getBoundingClientRect())
  if (isAnimating(props.target)) schedule()
}

function schedule(): void {
  frame ??= requestAnimationFrame(measure)
}

let resizeObserver: ResizeObserver | undefined
let mutationObserver: MutationObserver | undefined
let observed: HTMLElement | null = null

/*
 * What moves a part without resizing the target: inner scrolling (a wide
 * table's scroll box), content changes (sorting, opening a panel), state
 * attributes that restyle a part, and transitions or animations. A start
 * event begins per-frame measuring for one that starts without a mutation (a
 * hover transition); an end event catches the final position. Focus changes
 * only move the solid "focused" outline. Window scroll needs nothing: the
 * layer and the parts scroll together.
 */
const passiveEvents = [
  'scroll',
  'transitionstart',
  'transitionend',
  'animationstart',
  'animationend',
  'focusin',
  'focusout',
] as const

function observe(target: HTMLElement): void {
  observed = target
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(target)
  }
  if (typeof MutationObserver === 'function') {
    mutationObserver = new MutationObserver(schedule)
    mutationObserver.observe(target, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    })
  }
  for (const type of passiveEvents) {
    // Capture: scroll and focus events do not bubble from inner elements.
    target.addEventListener(type, schedule, { capture: true, passive: true })
  }
  window.addEventListener('resize', schedule, { passive: true })
}

function disconnect(): void {
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
  if (observed) {
    for (const type of passiveEvents) {
      observed.removeEventListener(type, schedule, { capture: true })
    }
  }
  window.removeEventListener('resize', schedule)
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
  observed = null
}

onMounted(() => {
  if (!props.target) return
  observe(props.target)
  measure()
})

onBeforeUnmount(disconnect)
</script>

<template>
  <!--
    Decorative: the parts it describes are already in the accessibility tree
    with their own roles and names, so the overlay is hidden from assistive
    technology. It never takes pointer events, so the demo underneath stays
    fully interactive.
  -->
  <div
    ref="layer"
    class="ghost-xray"
    data-testid="ghost-xray"
    aria-hidden="true"
  >
    <div
      v-for="(box, index) in boxes"
      :key="index"
      class="ghost-xray__part"
      :data-focused="box.focused ? '' : undefined"
      :style="{
        transform: `translate(${String(box.x)}px, ${String(box.y)}px)`,
        width: `${String(box.width)}px`,
        height: `${String(box.height)}px`,
      }"
    >
      <span v-if="box.showLabel" class="ghost-xray__label">{{
        box.label
      }}</span>
    </div>
  </div>
</template>
