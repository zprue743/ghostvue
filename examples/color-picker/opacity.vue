<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
} from '@ghostvue/themes'

const shade = ref<string | null>('#0f172a99')
</script>

<template>
  <div class="cover">
    <div
      class="photo"
      role="img"
      aria-label="Striped photo with the shade over it"
      :style="{ '--shade': shade ?? 'transparent' }"
    ></div>
    <span id="shade-label">Shade over the photo</span>
    <GhostColorPicker v-model="shade" alpha>
      <GhostColorPickerTrigger aria-labelledby="shade-label" />
      <GhostColorPickerContent>
        <GhostColorPickerPanel />
      </GhostColorPickerContent>
    </GhostColorPicker>
  </div>
</template>

<style scoped>
.cover {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
  max-inline-size: 22rem;
}

.photo {
  /* The shade over a stand-in for your photo. */
  background:
    linear-gradient(var(--shade), var(--shade)),
    repeating-linear-gradient(135deg, #f8fafc 0 1rem, #fbbf24 0 2rem);
  block-size: 7rem;
  border: 1px solid var(--ghost-border-strong);
  border-radius: var(--ghost-radius-md);
  box-sizing: border-box;
  forced-color-adjust: none;
  inline-size: 100%;
}
</style>
