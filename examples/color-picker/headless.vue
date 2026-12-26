<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
} from '@ghostvue/vue'

const paint = ref<string | null>('#0f766e')
const paints = [
  { value: '#0f766e', label: 'Lagoon' },
  { value: '#b45309', label: 'Amber' },
  { value: '#6d28d9', label: 'Iris' },
]
</script>

<template>
  <GhostColorPicker v-model="paint" :swatches="paints" alpha>
    <GhostColorPickerTrigger aria-label="Paint" class="field" />
    <GhostColorPickerContent class="popup">
      <GhostColorPickerPanel class="panel" />
    </GhostColorPickerContent>
  </GhostColorPicker>
</template>

<style scoped>
.field {
  align-items: center;
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 4px;
  color: CanvasText;
  display: flex;
  font: inherit;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  padding: 0.5rem 0.75rem;
}

.popup {
  background: Canvas;
  border: 1px solid currentcolor;
  border-radius: 4px;
  color: CanvasText;
  max-inline-size: 100vw;
  padding: 0.75rem;
}

.field :deep(.ghost-color-swatch),
.panel :deep(.ghost-color-swatch) {
  background: var(--ghost-color-swatch-color);
  block-size: 1.5rem;
  border: 1px solid CanvasText;
  display: block;
  forced-color-adjust: none;
  inline-size: 1.5rem;
}

.panel {
  --hue: hsl(var(--ghost-color-picker-hue) 100% 50%);

  display: grid;
  gap: 0.5rem;
  inline-size: 15rem;
}

.panel :deep([data-part='swatches']) {
  display: flex;
  gap: 0.75rem;
}

.panel :deep([data-part='swatch-option']) {
  align-items: center;
  display: flex;
}

.panel :deep([data-part='area']) {
  background:
    linear-gradient(to top, black, transparent),
    linear-gradient(to right, white, transparent), var(--hue);
  block-size: 8rem;
  border: 1px solid CanvasText;
  forced-color-adjust: none;
}

.panel :deep([data-part='area-thumb']),
.panel :deep([data-part='thumb']) {
  background: white;
  block-size: 1rem;
  border: 2px solid black;
  border-radius: 50%;
  box-sizing: border-box;
  forced-color-adjust: none;
  inline-size: 1rem;
}

.panel :deep([data-part='area-thumb']) {
  margin: -0.5rem;
}

.panel :deep([data-part='thumb']:focus-visible) {
  outline: 2px solid CanvasText;
  outline-offset: 2px;
}

.panel :deep([data-part='track']) {
  border: 1px solid CanvasText;
  forced-color-adjust: none;
}

.panel :deep([data-part='hue'] [data-part='track']) {
  background: linear-gradient(
    to right,
    red,
    yellow,
    lime,
    aqua,
    blue,
    magenta,
    red
  );
}

.panel :deep([data-part='saturation'] [data-part='track']) {
  background: linear-gradient(to right, white, var(--hue));
}

.panel :deep([data-part='brightness'] [data-part='track']) {
  background: linear-gradient(to right, black, var(--hue));
}

.panel :deep([data-part='opacity'] [data-part='track']) {
  background: linear-gradient(
    to right,
    transparent,
    var(--ghost-color-picker-color)
  );
}

.panel :deep([data-part='hex']) {
  box-sizing: border-box;
  font: inherit;
  inline-size: 100%;
  min-block-size: 2.75rem;
  padding-inline: 0.5rem;
}

.panel :deep([data-part='error']) {
  margin: 0;
}
</style>
