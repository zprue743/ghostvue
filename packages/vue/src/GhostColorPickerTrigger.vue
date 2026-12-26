<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue'

import {
  ghostColorPickerContextKey,
  type GhostColorPickerPartExposed,
  type GhostColorPickerTriggerElement,
  type GhostColorPickerTriggerSlotProps,
} from './ghost-color-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostColorSwatch from './GhostColorSwatch.vue'
import { useComboboxDialogTrigger } from './use-combobox-dialog-trigger'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the closed field. */
      as?: GhostColorPickerTriggerElement
      /** Disables the trigger only. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'button', 'disabled'>
  >(),
  { as: 'button', disabled: false },
)
defineSlots<{ default?(props: GhostColorPickerTriggerSlotProps): unknown }>()

const context = inject(ghostColorPickerContextKey)
if (!context) {
  throw new Error(
    'GhostColorPickerTrigger must be used inside GhostColorPicker',
  )
}
const { value: current, swatches, swatchIndex, messages } = context
const label = computed(() => swatches.value[swatchIndex.value]?.label)

const host = useTemplateRef('host')
const { element, triggerAttrs, handleClick, handleKeydown } =
  useComboboxDialogTrigger(context, {
    host,
    as: () => props.as,
    disabled: () => props.disabled,
  })

defineExpose<GhostColorPickerPartExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    class="ghost-color-picker-trigger"
    v-bind="triggerAttrs()"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot :value="current" :label="label">
      <span data-part="swatch">
        <GhostColorSwatch :color="current ?? 'transparent'" />
      </span>
      <span
        data-part="value"
        :data-placeholder="current === null ? '' : undefined"
        >{{ label ?? current ?? messages.empty }}</span
      >
    </slot>
  </component>
</template>
