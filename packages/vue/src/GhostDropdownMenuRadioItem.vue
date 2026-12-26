<script
  setup
  lang="ts"
  generic="TTarget extends GhostDropdownMenuRadioItemElement = 'div'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { noteEarlyCancellation } from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostDropdownMenuContextKey,
  ghostDropdownMenuRadioGroupContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuRadioItemElement,
  type GhostDropdownMenuRadioItemExposed,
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

const {
  as = 'div',
  value,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  disabled = false,
} = defineProps<
  {
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostDropdownMenuRadioItemElement
    value: string
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'as' | 'value' | 'disabled' | 'onSelect'
  >
>()

const emit = defineEmits<{
  select: [value: string, event: Event]
}>()

const menuContext = inject(ghostDropdownMenuContextKey)
const radioGroup = inject(ghostDropdownMenuRadioGroupContextKey)
if (!menuContext) {
  throw new Error(
    'GhostDropdownMenuRadioItem must be used inside GhostDropdownMenu',
  )
}
if (!radioGroup) {
  throw new Error(
    'GhostDropdownMenuRadioItem must be used inside GhostDropdownMenuRadioGroup',
  )
}
const menu = menuContext
const level = inject(menuLevelKey, null)
const group = radioGroup

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveDropdownMenuHtmlElement(hostRef.value))

const isDisabled = computed(() => group.disabled.value || disabled)
const checked = computed(() => group.isSelected(value))

const itemAttrs = computed(() => {
  return {
    ...omitMenuItemClickAttr(attrs),
    ...disabledClickGuard(isDisabled.value),
    role: 'menuitemradio',
    tabindex: -1,
    'aria-checked': checked.value ? 'true' : 'false',
    'aria-disabled': isDisabled.value ? 'true' : undefined,
    'data-part': 'radio-item',
    'data-value': value,
    'data-state': checked.value ? 'checked' : undefined,
    'data-disabled': isDisabled.value ? '' : undefined,
  }
})

function handleClick(event: MouseEvent): void {
  const isCancelled = runMenuItemConsumerClick(
    event,
    isDisabled.value,
    attrs,
    as,
  )
  if (!isCancelled) {
    return
  }
  group.select(value)
  emit('select', value, event)
  if (isCancelled()) {
    return
  }
  if (level) level.root.select()
  else menu.close()
}

defineExpose<GhostDropdownMenuRadioItemExposed>({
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
    @click.capture="noteEarlyCancellation"
    @click="handleClick"
  >
    <slot />
  </component>
</template>
