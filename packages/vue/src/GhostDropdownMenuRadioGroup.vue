<script setup lang="ts">
import { computed, provide, useAttrs } from 'vue'

import {
  ghostDropdownMenuRadioGroupContextKey,
  type GhostDropdownMenuRadioGroupElement,
} from './ghost-dropdown-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useControllableState } from './use-controllable-state'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostDropdownMenuRadioGroupElement
      modelValue?: string | undefined
      defaultValue?: string | undefined
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    modelValue: undefined,
    defaultValue: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const selectedValue = useControllableState<string | undefined>({
  prop: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  onChange: (next) => {
    if (next !== undefined) {
      emit('update:modelValue', next)
    }
  },
  allowControlledUndefined: true,
})

const groupDisabled = computed(() => props.disabled)

function select(value: string): void {
  if (groupDisabled.value) {
    return
  }
  selectedValue.value = value
}

function isSelected(value: string): boolean {
  return selectedValue.value === value
}

// Disablement is group-wide, so the context's item `value` argument is unused.
function isItemDisabled(): boolean {
  return groupDisabled.value
}

provide(ghostDropdownMenuRadioGroupContextKey, {
  selectedValue,
  disabled: groupDisabled,
  select,
  isSelected,
  isItemDisabled,
})

const attrs = useAttrs()

const groupAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  return {
    ...rest,
    role: 'group',
    'data-part': 'radio-group',
    'aria-disabled': props.disabled ? 'true' : undefined,
  }
})
</script>

<template>
  <component :is="props.as" v-bind="groupAttrs">
    <slot />
  </component>
</template>
