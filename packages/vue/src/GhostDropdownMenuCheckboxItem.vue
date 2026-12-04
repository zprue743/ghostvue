<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import {
  ghostDropdownMenuContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuCheckboxItemElement,
  type GhostDropdownMenuCheckboxItemExposed,
} from './ghost-dropdown-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'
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
const props = withDefaults(
  defineProps<
    {
      as?: GhostDropdownMenuCheckboxItemElement
      checked?: boolean | undefined
      /**
       * Same controlled state as `checked`, so plain `v-model` works like it does
       * on `GhostCheckbox` and `GhostSwitch`. `checked` wins when both are set.
       */
      modelValue?: boolean | undefined
      defaultChecked?: boolean
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    checked: undefined,
    modelValue: undefined,
    defaultChecked: false,
    disabled: false,
  },
)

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
  prop: () => props.checked ?? props.modelValue,
  defaultValue: () => props.defaultChecked,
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
    role: 'menuitemcheckbox',
    tabindex: -1,
    'aria-checked': isChecked.value ? 'true' : 'false',
    'aria-disabled': props.disabled ? 'true' : undefined,
    'data-part': 'checkbox-item',
    'data-state': isChecked.value ? 'checked' : 'unchecked',
    'data-disabled': props.disabled ? '' : undefined,
  }
})

function handleKeydown(event: KeyboardEvent): void {
  handleMenuCheckboxItemKeydown(event, props.disabled, element.value)
}

function handleClick(event: MouseEvent): void {
  if (!runMenuItemConsumerClick(event, props.disabled, attrs)) {
    return
  }
  if (event.defaultPrevented) {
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
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
