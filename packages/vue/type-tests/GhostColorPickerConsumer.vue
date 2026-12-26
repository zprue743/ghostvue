<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  type GhostColorPickerExposed,
  type GhostColorPickerMessages,
  type GhostColorPickerPartExposed,
  type GhostColorPickerSwatch,
} from '../src'

const brand = ref<string | null>(null)
const open = ref(false)
const swatches: readonly GhostColorPickerSwatch[] = [
  { value: '#1d4ed8', label: 'Cobalt' },
]
const messages: Partial<GhostColorPickerMessages> = { empty: 'None' }
const root = useTemplateRef<GhostColorPickerExposed>('root')
const panel = useTemplateRef<GhostColorPickerPartExposed>('panel')
</script>

<template>
  <GhostColorPicker
    ref="root"
    v-model="brand"
    v-model:open="open"
    :swatches="swatches"
    :messages="messages"
    alpha
    name="brand"
  >
    <GhostColorPickerTrigger
      as="div"
      aria-label="Brand color"
      @focus="root?.focus({ preventScroll: true })"
    >
      <template #default="{ value, label }">
        {{ label?.trim() ?? value?.trim() }}
        <!-- @vue-expect-error There can be no color. -->
        {{ value.trim() }}
      </template>
    </GhostColorPickerTrigger>
    <GhostColorPickerContent placement="top-start" :offset="4" class="popup">
      <GhostColorPickerPanel
        ref="panel"
        aria-label="Color"
        @click="panel?.element?.scrollIntoView()"
      />
    </GhostColorPickerContent>
  </GhostColorPicker>

  <!-- @vue-expect-error A color needs a name. -->
  <GhostColorPicker :swatches="[{ value: '#fff' }]" />
  <!-- @vue-expect-error Text only. -->
  <GhostColorPicker :model-value="255" />
</template>
