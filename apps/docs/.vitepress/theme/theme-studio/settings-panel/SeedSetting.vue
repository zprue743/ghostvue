<script setup lang="ts">
import { computed } from 'vue'

import type { GhostFieldControlSlotProps } from '@ghostvue/themes'

import type { SeedControl } from '../controls'
import type { ThemeColors } from '../generate-theme'
import type { SettingValue } from '../settings'
import ChoiceField from './ChoiceField.vue'
import ColorField from './ColorField.vue'

/* A color that a part of the palette is made from. */
const props = defineProps<{
  control: SeedControl
  value: SettingValue
  field: GhostFieldControlSlotProps
  labelId: string
  colors: ThemeColors
  /** The value that `colors` are made from. */
  shownValue: SettingValue
  narrow: boolean
}>()
const emit = defineEmits<{ change: [seed: string | undefined] }>()

const OWN = 'own'
const LEFT_OUT = 'left-out'

/** The chosen color. A starting point can have a hue instead. */
const chosen = computed(() =>
  typeof props.value === 'string' && props.value.startsWith('#')
    ? props.value
    : undefined,
)
const color = computed(
  () => chosen.value ?? props.colors[props.control.token]?.light,
)

const options = computed(() => [
  ...(props.control.alternatives ?? []).map(({ label, value }) => ({
    label,
    seed: value,
    value: value ?? LEFT_OUT,
  })),
  // It starts as the color that the theme has now.
  { label: 'Own color', seed: color.value, value: OWN },
])
const option = computed(
  () =>
    options.value.find(
      ({ seed, value }) => value !== OWN && seed === props.value,
    )?.value ?? OWN,
)

function choose(next: string): void {
  const picked = options.value.find(({ value }) => value === next)
  if (picked) emit('change', picked.seed)
}

/** What the theme uses where the chosen color would be hard to read. */
const moved = computed(() => {
  const used = props.colors[props.control.token]
  return props.control.exactOn &&
    chosen.value &&
    chosen.value === props.shownValue &&
    used &&
    used.light !== chosen.value.toLowerCase()
    ? used
    : undefined
})
</script>

<template>
  <ChoiceField
    v-if="control.alternatives"
    :options="options"
    :field="field"
    :label-id="labelId"
    :narrow="narrow"
    :model-value="option"
    @update:model-value="choose"
  />
  <!-- Beside the alternatives it is a second control, with its own name. -->
  <ColorField
    v-if="option === OWN"
    v-bind="
      control.alternatives
        ? {
            'aria-label': `${control.label}, own color`,
            'aria-describedby': field['aria-describedby'],
            'aria-invalid': field['aria-invalid'],
          }
        : { ...field, 'aria-labelledby': labelId }
    "
    :color="color"
    @change="(next) => emit('change', next)"
  />
  <p v-if="moved" class="theme-setting__moved">
    You chose <code>{{ chosen }}</code>. {{ control.exactOn }} use
    <code>{{ moved.light }}</code> in light mode and
    <code>{{ moved.dark }}</code> in dark mode, so that their text is easy to
    read.
  </p>
</template>
