<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  navigationMenuContextKey,
  navigationMenuItemKey,
  type GhostNavigationMenuExposed,
  type GhostNavigationMenuTriggerProps,
  type GhostNavigationMenuTriggerSlotProps,
} from './ghost-navigation-menu'

const props = withDefaults(
  defineProps<
    GhostNavigationMenuTriggerProps &
      /* @vue-ignore */ GhostHostAttributes<'button', 'disabled'>
  >(),
  { disabled: false },
)

defineSlots<{
  /** The name of the section. Text only: it is the content of a button. */
  default?(props: GhostNavigationMenuTriggerSlotProps): unknown
}>()

const injectedMenu = inject(navigationMenuContextKey)
const injectedItem = inject(navigationMenuItemKey)
if (!injectedMenu || !injectedItem) {
  throw new Error(
    'GhostNavigationMenuTrigger must be used inside GhostNavigationMenuItem',
  )
}
const menu = injectedMenu
const item = injectedItem
const { contentId, hasPanel, isOpen } = item

const element = useTemplateRef<HTMLButtonElement>('element')

// Before the watchers of the parts read whether the item is open.
watch(
  () => props.disabled,
  (isDisabled) => {
    item.isDisabled.value = isDisabled
  },
  { immediate: true, flush: 'sync' },
)

onMounted(() => {
  item.trigger.value = element.value
})
onBeforeUnmount(() => {
  item.trigger.value = null
  item.isDisabled.value = false
})

defineExpose<GhostNavigationMenuExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <button
    ref="element"
    type="button"
    class="ghost-navigation-menu-trigger"
    data-part="trigger"
    :data-orientation="menu.orientation.value"
    :data-state="isOpen ? 'open' : 'closed'"
    :disabled="disabled"
    :aria-expanded="isOpen"
    :aria-controls="isOpen && hasPanel ? contentId : undefined"
    @pointerdown="menu.press(item)"
    @click="menu.click(item, $event)"
    @pointermove="menu.triggerMove(item, $event)"
    @pointerleave="menu.triggerLeave(item, $event)"
  >
    <slot :open="isOpen" />
  </button>
</template>
