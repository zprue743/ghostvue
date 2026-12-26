<script setup lang="ts">
import { inject, useTemplateRef } from 'vue'

import {
  navigationMenuContextKey,
  type GhostNavigationMenuExposed,
  type GhostNavigationMenuListProps,
} from './ghost-navigation-menu'

defineProps</* @vue-ignore */ GhostNavigationMenuListProps>()

defineSlots<{
  /** The items. */
  default?(): unknown
}>()

const context = inject(navigationMenuContextKey)
if (!context) {
  throw new Error(
    'GhostNavigationMenuList must be used inside GhostNavigationMenu',
  )
}
const { orientation } = context

// In the template, `role="list"` is written out because Safari drops the role of a
// list without markers.
const element = useTemplateRef<HTMLElement>('element')

defineExpose<GhostNavigationMenuExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <ul
    ref="element"
    class="ghost-navigation-menu-list"
    role="list"
    data-part="list"
    :data-orientation="orientation"
  >
    <slot />
  </ul>
</template>
