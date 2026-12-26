<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  GhostColorSwatch,
} from '@ghostvue/themes'

const label = ref<string | null>('#be123c')
const status = ref('Saved')
const requests = ref(0)

let timer: ReturnType<typeof setTimeout> | undefined
watch(label, () => {
  status.value = 'Saving'
  clearTimeout(timer)
  timer = setTimeout(() => {
    // Send the color to your server here.
    requests.value += 1
    status.value = 'Saved'
  }, 600)
})
onBeforeUnmount(() => {
  clearTimeout(timer)
})
</script>

<template>
  <div class="label">
    <p>
      <GhostColorSwatch :color="label ?? 'transparent'" size="lg" />
      Urgent
    </p>
    <GhostColorPicker v-model="label">
      <GhostColorPickerTrigger aria-label="Color of the Urgent label" />
      <GhostColorPickerContent>
        <GhostColorPickerPanel />
      </GhostColorPickerContent>
    </GhostColorPicker>
    <p>
      <span role="status">{{ status }}</span>, requests sent: {{ requests }}
    </p>
  </div>
</template>

<style scoped>
.label {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.label p {
  margin: 0;
}
</style>
