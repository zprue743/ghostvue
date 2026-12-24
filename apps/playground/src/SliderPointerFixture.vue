<script setup lang="ts">
import { GhostSlider as ThemedSlider } from '@ghostvue/themes'
import { GhostSlider } from '@ghostvue/vue'

/*
 * Browser fixture for GhostSlider pointer input. The headless sliders get only
 * this file's CSS, which never sets `pointer-events`: the component alone must
 * let a press on the painted fill reach the track.
 */
</script>

<template>
  <h1>Slider pointer input</h1>

  <section aria-labelledby="disabled-title">
    <h2 id="disabled-title">Disabled</h2>
    <GhostSlider
      class="pointer-slider"
      aria-label="Disabled single"
      disabled
      :default-value="60"
      data-testid="slider-disabled-single"
    />
    <GhostSlider
      class="pointer-slider"
      aria-label="Disabled range"
      disabled
      range
      :default-value="[25, 75]"
      data-testid="slider-disabled-range"
    />
  </section>

  <section aria-labelledby="themed-title">
    <h2 id="themed-title">Themed</h2>
    <ThemedSlider
      aria-label="Themed single"
      :default-value="60"
      data-testid="slider-themed-single"
    />
    <ThemedSlider
      aria-label="Themed range"
      range
      :default-value="[25, 75]"
      data-testid="slider-themed-range"
    />
  </section>
</template>

<style>
.pointer-slider {
  block-size: 1.5rem;
  inline-size: 20rem;
}

.pointer-slider [data-part='track'] {
  background: GrayText;
}

.pointer-slider [data-part='range'] {
  background: Highlight;
}

.pointer-slider [data-part='thumb'] {
  background: Canvas;
  block-size: 1rem;
  border: 2px solid Highlight;
  box-sizing: border-box;
  inline-size: 1rem;
}
</style>
