<script setup lang="ts">
import { ref } from 'vue'

import { GhostSlider } from '@ghostvue/themes'

const MIN = 6
const MAX = 22

const hours = ref<readonly [number, number]>([9, 17])

function clock(hour: number): string {
  return `${String(hour % 12 || 12)} ${hour < 12 ? 'AM' : 'PM'}`
}

function position(hour: number): string {
  return `${String(((hour - MIN) / (MAX - MIN)) * 100)}%`
}
</script>

<template>
  <div class="hours">
    <span id="hours-label">Opening hours</span>
    <GhostSlider
      v-model="hours"
      class="hours__slider"
      range
      aria-labelledby="hours-label"
      :min="MIN"
      :max="MAX"
      :format-value="clock"
    >
      <!-- Each thumb already reads out its value, so the bubbles stay silent. -->
      <span
        v-for="(hour, thumb) in hours"
        :key="thumb"
        class="hours__bubble"
        aria-hidden="true"
        :style="{ insetInlineStart: position(hour) }"
      >
        <span class="hours__text">{{ clock(hour) }}</span>
      </span>
    </GhostSlider>
    <span>Open {{ clock(hours[0]) }} to {{ clock(hours[1]) }}</span>
  </div>
</template>

<style scoped>
.hours {
  color: var(--ghost-text-default);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  font-size: var(--ghost-type-size-sm);
  line-height: 1.25rem;
  max-inline-size: 26rem;
  padding-inline: 1rem;
}

/* The themed slider passes `class` to its inner root, so reach it with :deep(). */
.hours :deep(.hours__slider) {
  margin-block-start: 1rem;
}

/* No width of its own, so the text is centered on the thumb's position. */
.hours__bubble {
  display: flex;
  inline-size: 0;
  inset-block-end: calc(50% + var(--ghost-track-thumb-md) / 2 + 0.25rem);
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  position: absolute;
}

.hours__slider:is(:hover, :focus-within) .hours__bubble {
  opacity: 1;
}

.hours__text {
  background: var(--ghost-elevation-2-bg);
  border: var(--ghost-border-hairline-width) solid
    var(--ghost-elevation-2-border);
  border-radius: var(--ghost-radius-sm);
  box-shadow: var(--ghost-elevation-2-shadow);
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
  padding-inline: 0.375rem;
  white-space: nowrap;
}
</style>
