<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  type GhostColorPickerPartExposed,
  type GhostColorPickerSwatch,
} from '../src/components'

const swatches: GhostColorPickerSwatch[] = []
const brand = ref<string | null>(null)
const content = useTemplateRef<GhostColorPickerPartExposed>('content')
</script>

<template>
  <GhostColorPicker v-model="brand" :swatches="swatches">
    <GhostColorPickerTrigger
      size="sm"
      block
      aria-label="Brand color"
      @click="content?.element?.focus()"
    >
      <template #default="{ label }">{{ label?.trim() }}</template>
    </GhostColorPickerTrigger>
    <!-- @vue-expect-error There are three sizes. -->
    <GhostColorPickerTrigger size="huge" />
    <GhostColorPickerContent ref="content" placement="top" class="popup">
      <GhostColorPickerPanel class="panel" />
    </GhostColorPickerContent>
    <!-- @vue-expect-error An unknown side. -->
    <GhostColorPickerContent placement="middle" />
  </GhostColorPicker>
</template>
