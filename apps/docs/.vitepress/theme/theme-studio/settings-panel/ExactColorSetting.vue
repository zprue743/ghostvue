<script setup lang="ts">
import { computed } from 'vue'

import type { GhostFieldControlSlotProps } from '@ghostvue/themes'

import { isColorPair, type ExactColorControl } from '../controls'
import type { ThemeColors } from '../generate-theme'
import type { SettingValue } from '../settings'
import ColorField from './ColorField.vue'

/* The same color for light and for dark mode. */
const props = defineProps<{
  control: ExactColorControl
  value: SettingValue
  field: GhostFieldControlSlotProps
  labelId: string
  colors: ThemeColors
}>()
const emit = defineEmits<{
  change: [pair: { light: string; dark: string }]
  mode: [mode: 'light' | 'dark']
}>()

const modes = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
] as const

/** The exact colors, or those that the theme has made. */
const pair = computed(() =>
  isColorPair(props.value) ? props.value : props.colors[props.control.token],
)

function change(mode: 'light' | 'dark', color: string): void {
  emit('mode', mode)
  // `defineTheme` takes both, so the other one stays as it is in the theme.
  emit('change', {
    light: color,
    dark: color,
    ...pair.value,
    [mode]: color,
  })
}
</script>

<template>
  <div class="theme-setting__pair">
    <div v-for="{ id, label } in modes" :key="id">
      <span :id="`${labelId}-${id}`" class="theme-setting__mode">{{
        label
      }}</span>
      <ColorField
        :aria-labelledby="`${labelId} ${labelId}-${id}`"
        :aria-describedby="field['aria-describedby']"
        :aria-invalid="field['aria-invalid']"
        :alpha="control.alpha"
        :color="pair?.[id]"
        @change="(color) => change(id, color)"
      />
    </div>
  </div>
</template>
