<script
  setup
  lang="ts"
  generic="TTarget extends GhostMenubarRadioItemElement = 'div'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { watchEarlyCancellation } from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostMenubarMenuContextKey,
  ghostMenubarMenuRadioGroupContextKey,
  resolveMenubarHtmlElement,
  type GhostMenubarRadioItemElement,
  type GhostMenubarRadioItemExposed,
} from './ghost-menubar'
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
    as?: TTarget | GhostMenubarRadioItemElement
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

const menuContext = inject(ghostMenubarMenuContextKey)
const radioGroup = inject(ghostMenubarMenuRadioGroupContextKey)
if (!menuContext) {
  throw new Error('GhostMenubarRadioItem must be used inside GhostMenubarMenu')
}
if (!radioGroup) {
  throw new Error(
    'GhostMenubarRadioItem must be used inside GhostMenubarRadioGroup',
  )
}
const menu = menuContext
const group = radioGroup

const level = inject(menuLevelKey, null)
const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveMenubarHtmlElement(hostRef.value))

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

defineExpose<GhostMenubarRadioItemExposed>({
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
