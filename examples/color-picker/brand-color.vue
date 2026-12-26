<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  type GhostColorPickerSwatch,
} from '@ghostvue/themes'

const swatches: GhostColorPickerSwatch[] = [
  { value: '#1d4ed8', label: 'Cobalt' },
  { value: '#0f766e', label: 'Lagoon' },
  { value: '#15803d', label: 'Fern' },
  { value: '#b45309', label: 'Amber' },
  { value: '#be123c', label: 'Cherry' },
  { value: '#6d28d9', label: 'Iris' },
]

const brand = ref<string | null>(null)
const saved = ref('')

function save(event: Event): void {
  const data = new FormData(event.target as HTMLFormElement)
  saved.value = `Saved: ${data.get('brand') as string}`
}
</script>

<template>
  <form class="workspace" @submit.prevent="save">
    <GhostField required>
      <GhostFieldLabel>Brand color</GhostFieldLabel>
      <GhostFieldControl v-slot="control">
        <GhostColorPicker
          v-model="brand"
          :swatches="swatches"
          name="brand"
          required
        >
          <GhostColorPickerTrigger v-bind="control" />
          <GhostColorPickerContent>
            <GhostColorPickerPanel />
          </GhostColorPickerContent>
        </GhostColorPicker>
      </GhostFieldControl>
      <GhostFieldDescription>
        Invoices and emails use it for their header.
      </GhostFieldDescription>
    </GhostField>
    <GhostButton type="submit">Save</GhostButton>
    <p role="status">{{ saved }}</p>
  </form>
</template>

<style scoped>
.workspace {
  display: grid;
  gap: var(--ghost-space-gap-md);
  justify-items: start;
  max-inline-size: 22rem;
}

.workspace > :first-child {
  inline-size: 100%;
}

.workspace p {
  margin: 0;
  min-block-size: 1lh;
}
</style>
