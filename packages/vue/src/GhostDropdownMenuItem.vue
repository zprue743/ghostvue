<script
  setup
  lang="ts"
  generic="TTarget extends GhostDropdownMenuItemElement = 'div'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { watchEarlyCancellation } from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostDropdownMenuContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuItemElement,
  type GhostDropdownMenuItemExposed,
} from './ghost-dropdown-menu'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  omitMenuItemClickAttr,
  runMenuItemConsumerClick,
} from './menu-item-activation'

import { menuLevelKey } from './use-ghost-menu-branch'

defineOptions({
  inheritAttrs: false,
})

// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
const { as = 'div', disabled = false } = defineProps<
  {
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostDropdownMenuItemElement
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'as' | 'disabled' | 'onSelect'
  >
>()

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
    ...disabledClickGuard(disabled),
    role: 'menuitem',
    tabindex: -1,
    'aria-disabled': disabled ? 'true' : undefined,
    'data-part': 'item',
    'data-disabled': disabled ? '' : undefined,
  }
})

function handleClick(event: MouseEvent): void {
  const isCancelled = runMenuItemConsumerClick(event, disabled, attrs, as)
  if (!isCancelled) {
    return
  }
  emit('select', event)
  if (isCancelled()) {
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
  <component
    :is="as"
    ref="host"
    v-bind="itemAttrs"
    @vue:mounted="watchEarlyCancellation"
    @click="handleClick"
  >
    <slot />
  </component>
</template>
