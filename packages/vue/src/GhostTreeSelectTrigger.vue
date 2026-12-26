<script setup lang="ts">
import { inject, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTreeSelectContextKey,
  type GhostTreeSelectPartExposed,
  type GhostTreeSelectTriggerElement,
} from './ghost-tree-select'
import { useComboboxDialogTrigger } from './use-combobox-dialog-trigger'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the closed field. */
      as?: GhostTreeSelectTriggerElement
      /** Disables the trigger only. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'button', 'disabled'>
  >(),
  { as: 'button', disabled: false },
)
defineSlots<{ default?(): unknown }>()

const context = inject(ghostTreeSelectContextKey)
if (!context) {
  throw new Error('GhostTreeSelectTrigger must be used inside GhostTreeSelect')
}

const host = useTemplateRef('host')
const { element, triggerAttrs, handleClick, handleKeydown } =
  useComboboxDialogTrigger(context, {
    host,
    as: () => props.as,
    disabled: () => props.disabled,
  })

defineExpose<GhostTreeSelectPartExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    class="ghost-tree-select-trigger"
    v-bind="triggerAttrs()"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </component>
</template>
