<script setup lang="ts">
import { computed } from 'vue'

import type { GhostFieldControlSlotProps } from '@ghostvue/themes'

import type { ThemeSpring } from '../../../../../../packages/themes/scripts/lib/define-theme'
import type { SpringControl } from '../controls'
import type { SettingValue } from '../settings'
import NumbersSetting from './NumbersSetting.vue'

const props = defineProps<{
  control: SpringControl
  value: SettingValue
  field: GhostFieldControlSlotProps
  labelId: string
}>()
const emit = defineEmits<{ change: [spring: ThemeSpring] }>()

const parts = [
  { part: 'stiffness', label: 'Stiffness', min: 1, max: 2000, step: 20 },
  { part: 'damping', label: 'Damping', min: 0.1, max: 1000, step: 1 },
  { part: 'mass', label: 'Mass', min: 0.1, max: 100, step: 0.1 },
] as const

const spring = computed(() => ({ mass: 1, ...(props.value as ThemeSpring) }))
const numbers = computed(() =>
  parts.map(({ part, ...limits }) => ({
    ...limits,
    value: spring.value[part],
  })),
)

function change(index: number, value: number): void {
  const changed = parts[index]
  if (changed) emit('change', { ...spring.value, [changed.part]: value })
}
</script>

<template>
  <NumbersSetting
    :label="control.label"
    :numbers="numbers"
    :field="field"
    :label-id="labelId"
    @change="change"
  />
</template>
