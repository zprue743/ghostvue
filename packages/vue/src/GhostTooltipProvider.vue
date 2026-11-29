<script setup lang="ts">
/**
 * Groups adjacent `GhostTooltip` trees so pointer moves between triggers can
 * skip the open delay within `skipDelayDuration` after a prior tooltip closes,
 * and so opening one tooltip hides any other open tooltip in the group.
 */
import { computed, provide, shallowRef } from 'vue'

import {
  ghostTooltipProviderContextKey,
  type GhostTooltipProviderProps,
} from './ghost-tooltip-provider'

const props = withDefaults(defineProps<GhostTooltipProviderProps>(), {
  delayDuration: 700,
  skipDelayDuration: 300,
})

defineSlots<{
  default(): unknown
}>()

const anyTooltipHasOpened = shallowRef(false)
const openTooltipCount = shallowRef(0)
const lastTooltipClosedAt = shallowRef<number | null>(null)
// Dismiss callbacks of descendants that are currently open. Not reactive: it is
// only read when another descendant opens.
const openTooltipDismissers = new Set<() => void>()

function resolveOpenDelay(
  tooltipDelay: number | undefined,
  viaPointer: boolean,
): number {
  const base = tooltipDelay ?? props.delayDuration
  if (!viaPointer) {
    return base
  }
  if (!anyTooltipHasOpened.value) {
    return base
  }
  // Adjacent hover while another tooltip in this provider is still open.
  if (openTooltipCount.value > 0) {
    return 0
  }
  const closedAt = lastTooltipClosedAt.value
  if (closedAt !== null && Date.now() - closedAt < props.skipDelayDuration) {
    return 0
  }
  return base
}

function onTooltipDidOpen(dismiss?: () => void): void {
  anyTooltipHasOpened.value = true
  openTooltipCount.value += 1
  // Hand off instead of stacking: a skip-delay show opens the next tooltip
  // while the previous one is still inside its `closeDelay`, so without this
  // both messages would be visible at once (#505). Copy first because a
  // dismiss callback may close synchronously and later report back here.
  for (const dismissOther of [...openTooltipDismissers]) {
    if (dismissOther !== dismiss) {
      dismissOther()
    }
  }
  if (dismiss) {
    openTooltipDismissers.add(dismiss)
  }
}

function onTooltipDidClose(dismiss?: () => void): void {
  openTooltipCount.value = Math.max(0, openTooltipCount.value - 1)
  lastTooltipClosedAt.value = Date.now()
  if (dismiss) {
    openTooltipDismissers.delete(dismiss)
  }
}

provide(ghostTooltipProviderContextKey, {
  delayDuration: computed(() => props.delayDuration),
  skipDelayDuration: computed(() => props.skipDelayDuration),
  resolveOpenDelay,
  onTooltipDidOpen,
  onTooltipDidClose,
})
</script>

<template>
  <slot />
</template>
