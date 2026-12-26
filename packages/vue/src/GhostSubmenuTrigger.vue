<script setup lang="ts">
import { inject, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import { isImeComposing } from './is-ime-composing'
import { submenuKey } from './use-ghost-menu-branch'

const props = withDefaults(
  defineProps<
    { disabled?: boolean } & /* @vue-ignore */ GhostHostAttributes<
      'button',
      'disabled'
    >
  >(),
  {
    disabled: false,
  },
)
defineSlots<{ default(): unknown }>()
defineOptions({ inheritAttrs: false })

const injected = inject(submenuKey)
if (!injected)
  throw new Error('GhostSubmenuTrigger must be used inside GhostSubmenu')
const submenu = injected
const { branch } = submenu
const element = useTemplateRef<HTMLButtonElement>('trigger')
watch(element, submenu.setTrigger, { flush: 'sync' })
watch(() => props.disabled, submenu.setDisabled, {
  immediate: true,
  flush: 'sync',
})

function open(): void {
  branch.level.parent?.open(branch, true)
}

function handleKeydown(event: KeyboardEvent): void {
  const forward =
    branch.level.root.direction() === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
  if (
    event.key === forward &&
    !event.defaultPrevented &&
    // Browser and system shortcuts, such as Alt+Right for forward.
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !isImeComposing(event)
  ) {
    event.preventDefault()
    open()
  }
}
</script>

<template>
  <button
    v-bind="$attrs"
    :id="submenu.triggerId()"
    ref="trigger"
    type="button"
    role="menuitem"
    tabindex="-1"
    aria-haspopup="menu"
    :aria-expanded="branch.level.visible()"
    :aria-controls="branch.level.visible() ? submenu.contentId() : undefined"
    :aria-disabled="disabled || undefined"
    data-part="sub-trigger"
    :data-disabled="disabled ? '' : undefined"
    :data-state="branch.level.visible() ? 'open' : 'closed'"
    @click="open"
    @keydown="handleKeydown"
    @pointerenter="submenu.hoverIn"
    @pointerleave="submenu.hoverOut($event, 'trigger')"
  >
    <slot />
  </button>
</template>
