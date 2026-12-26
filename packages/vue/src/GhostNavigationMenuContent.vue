<script setup lang="ts">
import { inject, onBeforeUnmount, useTemplateRef, watch } from 'vue'

import {
  navigationMenuContextKey,
  navigationMenuItemKey,
  type GhostNavigationMenuContentProps,
  type GhostNavigationMenuExposed,
} from './ghost-navigation-menu'
import { useContentPartId } from './registration-owner'
import { useGhostPresence } from './use-ghost-presence'

defineProps</* @vue-ignore */ GhostNavigationMenuContentProps>()

defineSlots<{
  /** Any markup. Every link in it must be reachable without the panel too. */
  default?(): unknown
}>()

const injectedMenu = inject(navigationMenuContextKey)
const injectedItem = inject(navigationMenuItemKey)
if (!injectedMenu || !injectedItem) {
  throw new Error(
    'GhostNavigationMenuContent must be used inside GhostNavigationMenuItem',
  )
}
const menu = injectedMenu
const item = injectedItem
const { orientation } = menu
const { isOpen } = item

const element = useTemplateRef<HTMLElement>('element')
const contentId = useContentPartId(item, () => isOpen.value)
const { dataState, isExiting, isPresent } = useGhostPresence({
  present: isOpen,
  element: () => element.value,
})

item.hasPanel.value = true

watch(
  element,
  (panel) => {
    item.panel.value = panel
  },
  { flush: 'post' },
)
// Runs before the panel is hidden, which would drop the focus in it.
watch(isOpen, (open) => {
  if (!open) menu.rescueFocus(item)
})
onBeforeUnmount(() => {
  menu.rescueFocus(item)
  item.panel.value = null
  item.hasPanel.value = false
})

defineExpose<GhostNavigationMenuExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <div
    v-if="isPresent"
    :id="contentId"
    ref="element"
    class="ghost-navigation-menu-content"
    data-part="content"
    :data-orientation="orientation"
    :data-state="dataState"
    :inert="isExiting || undefined"
    @click="menu.keepOpen()"
    @pointerenter="menu.panelEnter"
    @pointerleave="menu.panelLeave"
  >
    <slot />
  </div>
</template>
