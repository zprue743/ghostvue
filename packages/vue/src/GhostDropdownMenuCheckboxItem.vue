<script
  setup
  lang="ts"
  generic="TTarget extends GhostDropdownMenuCheckboxItemElement = 'div'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { watchEarlyCancellation } from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostDropdownMenuContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuCheckboxItemElement,
  type GhostDropdownMenuCheckboxItemExposed,
} from './ghost-dropdown-menu'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  handleMenuCheckboxItemKeydown,
  omitMenuItemClickAttr,
  runMenuItemConsumerClick,
} from './menu-item-activation'
import { useControllableState } from './use-controllable-state'

defineOptions({
  inheritAttrs: false,
})

// `undefined` defaults keep omitted `checked` and `modelValue` uncontrolled
// instead of Vue's boolean coercion to `false`.
const {
  as = 'div',
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- without it Vue casts an absent Boolean to `false`
  checked = undefined,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- without it Vue casts an absent Boolean to `false`
  modelValue = undefined,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  defaultChecked = false,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  disabled = false,
} = defineProps<
  {
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostDropdownMenuCheckboxItemElement
    checked?: boolean | undefined
    /**
     * Same controlled state as `checked`, so plain `v-model` works like it does
     * on `GhostCheckbox` and `GhostSwitch`. `checked` wins when both are set.
     */
    modelValue?: boolean | undefined
    defaultChecked?: boolean
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'as' | 'checked' | 'modelValue' | 'defaultChecked' | 'disabled'
  >
>()

const emit = defineEmits<{
  'update:checked': [checked: boolean]
  'update:modelValue': [checked: boolean]
}>()

inject(ghostDropdownMenuContextKey, null)

const isChecked = useControllableState<boolean>({
  // Both model names drive one state. Without the `modelValue` prop, plain
  // `v-model` used to fall through `inheritAttrs: false` as an attribute and
  // silently do nothing. Every change is emitted under both names so either
  // binding style stays in sync; an unbound emit is a no-op.
  prop: () => checked ?? modelValue,
  defaultValue: () => defaultChecked,
  onChange: (next) => {
    emit('update:checked', next)
    emit('update:modelValue', next)
  },
})

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveDropdownMenuHtmlElement(hostRef.value))

const itemAttrs = computed(() => {
  return {
    ...omitMenuItemClickAttr(attrs),
    ...disabledClickGuard(disabled),
    role: 'menuitemcheckbox',
    tabindex: -1,
    'aria-checked': isChecked.value ? 'true' : 'false',
    'aria-disabled': disabled ? 'true' : undefined,
    'data-part': 'checkbox-item',
    'data-state': isChecked.value ? 'checked' : 'unchecked',
    'data-disabled': disabled ? '' : undefined,
  }
})

function handleKeydown(event: KeyboardEvent): void {
  handleMenuCheckboxItemKeydown(event, disabled, element.value)
}

function handleClick(event: MouseEvent): void {
  const isCancelled = runMenuItemConsumerClick(event, disabled, attrs, as)
  if (!isCancelled) {
    return
  }
  if (isCancelled()) {
    return
  }
  isChecked.value = !isChecked.value
}

defineExpose<GhostDropdownMenuCheckboxItemExposed>({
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
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
