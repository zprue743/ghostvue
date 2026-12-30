<script setup lang="ts">
import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
} from '@ghostvue/themes'

/*
 * A color picker behind a small field. Attributes such as `id` and
 * `aria-labelledby` go to the field.
 */
defineOptions({ inheritAttrs: false })

defineProps<{ color: string | undefined; alpha?: boolean }>()
const emit = defineEmits<{ change: [color: string] }>()

function onChange(color: string | null): void {
  if (color !== null) emit('change', color)
}
</script>

<template>
  <GhostColorPicker
    :model-value="color ?? null"
    :alpha="alpha"
    @update:model-value="onChange"
  >
    <GhostColorPickerTrigger size="sm" block v-bind="$attrs" />
    <GhostColorPickerContent>
      <GhostColorPickerPanel />
    </GhostColorPickerContent>
  </GhostColorPicker>
</template>
