<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import {
  ghostDropdownMenuContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuItemElement,
  type GhostDropdownMenuItemExposed,
} from './ghost-dropdown-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  omitMenuItemClickAttr,
  runMenuItemConsumerClick,
} from './menu-item-activation'

import { menuLevelKey } from './use-ghost-menu-branch'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostDropdownMenuItemElement
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'onSelect'>
  >(),
  {
    as: 'div',
    disabled: false,
  },
)

const emit = defineEmits<{
  select: [event: Event]
}>()

const injected = inject(ghostDropdownMenuContextKey)
if (!injected) {
  throw new Error('GhostDropdownMenuItem must be used inside GhostDropdownMenu')
}
const context = injected
const level = inject(menuLevelKey, null)

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveDropdownMenuHtmlElement(hostRef.value))

const itemAttrs = computed(() => {
  return {
    ...omitMenuItemClickAttr(attrs),
    role: 'menuitem',
    tabindex: -1,
    'aria-disabled': props.disabled ? 'true' : undefined,
    'data-part': 'item',
    'data-disabled': props.disabled ? '' : undefined,
  }
})

function handleClick(event: MouseEvent): void {
  if (!runMenuItemConsumerClick(event, props.disabled, attrs)) {
    return
  }
  emit('select', event)
  if (event.defaultPrevented) {
    return
  }
  if (level) level.root.select()
  else context.close()
}

defineExpose<GhostDropdownMenuItemExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="itemAttrs" @click="handleClick">
    <slot />
  </component>
</template>
