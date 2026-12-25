<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  navigationMenuContextKey,
  navigationMenuItemKey,
  type GhostNavigationMenuExposed,
  type GhostNavigationMenuItemProps,
  type NavigationMenuItem,
} from './ghost-navigation-menu'
import { useGhostId } from './use-ghost-id'

const props = defineProps<
  GhostNavigationMenuItemProps &
    /* @vue-ignore */ GhostHostAttributes<'li', 'value'>
>()

defineSlots<{
  /** A trigger with its content, or a link. */
  default?(): unknown
}>()

const context = inject(navigationMenuContextKey)
if (!context) {
  throw new Error(
    'GhostNavigationMenuItem must be used inside GhostNavigationMenu',
  )
}
const { openItem, orientation, register } = context

const element = useTemplateRef<HTMLElement>('element')
const defaultContentId = useGhostId('ghost-navigation-menu-content')
const customContentId = shallowRef<string | null>(null)

const item: NavigationMenuItem = {
  value: () => props.value,
  isDisabled: shallowRef(false),
  isLeaving: false,
  element,
  trigger: shallowRef(null),
  panel: shallowRef(null),
  hasPanel: shallowRef(false),
  isOpen: computed(() => openItem.value === item),
  defaultContentId,
  contentId: computed(() => customContentId.value ?? defaultContentId.value),
  setContentId(id) {
    customContentId.value = id
  },
}
const { isOpen, trigger } = item

provide(navigationMenuItemKey, item)

const unregister = register(item)

onBeforeUnmount(() => {
  item.isLeaving = true
  context.rescueFocus(item)
  unregister()
})

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    await nextTick()
    if (trigger.value && !item.hasPanel.value) {
      logGhostCode('GHOST223', { value: String(props.value) })
    }
  })
}

defineExpose<GhostNavigationMenuExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <li
    ref="element"
    class="ghost-navigation-menu-item"
    data-part="item"
    :data-orientation="orientation"
    :data-state="isOpen ? 'open' : 'closed'"
  >
    <slot />
  </li>
</template>
