<script setup lang="ts">
import { GhostSlider } from '@ghostvue/vue'

/*
 * Browser fixture for headless GhostSlider sizing: plain author classes and
 * media queries, with no `!important`, must size and hide the root, and the
 * rail and thumbs must follow the author-sized root in both orientations and
 * text directions. No theme class is applied, so only this file's CSS and the
 * component's own inline styles take part.
 */
const geometry = [
  { id: 'h-ltr', dir: 'ltr', orientation: 'horizontal' },
  { id: 'h-rtl', dir: 'rtl', orientation: 'horizontal' },
  { id: 'v-ltr', dir: 'ltr', orientation: 'vertical' },
  { id: 'v-rtl', dir: 'rtl', orientation: 'vertical' },
] as const
</script>

<template>
  <h1>Slider author CSS</h1>

  <section aria-labelledby="sizing-title">
    <h2 id="sizing-title">Sizing and hiding</h2>
    <GhostSlider
      class="scrubber"
      aria-label="Film position"
      :default-value="25"
      data-testid="slider-classed"
    />
    <GhostSlider
      class="scrubber scrubber-wide-only"
      aria-label="Zoom"
      :default-value="25"
      data-testid="slider-wide-only"
    />
    <div class="row">
      <GhostSlider
        aria-label="Default length"
        :default-value="25"
        data-testid="slider-default"
      />
      <button type="button">Next</button>
    </div>
  </section>

  <section aria-labelledby="slot-title">
    <h2 id="slot-title">Default slot</h2>
    <div class="row">
      <GhostSlider
        aria-label="Labelled default"
        :default-value="25"
        data-testid="slider-slot-default"
        ><span class="slot-label">Volume</span></GhostSlider
      >
      <GhostSlider
        class="tall"
        orientation="vertical"
        aria-label="Labelled vertical"
        :default-value="25"
        data-testid="slider-slot-vertical"
        ><span class="slot-label">Gain</span></GhostSlider
      >
    </div>
    <GhostSlider
      class="scrubber"
      aria-label="Labelled classed"
      :default-value="25"
      data-testid="slider-slot-classed"
      ><span class="slot-label">Position</span></GhostSlider
    >
  </section>

  <section aria-labelledby="float-title">
    <h2 id="float-title">After a float</h2>
    <div class="float-host">
      <div class="tall-float" data-testid="external-float"></div>
      <GhostSlider
        aria-label="Beside a float"
        :default-value="25"
        data-testid="slider-beside-float"
        ><span class="slot-label">Beside</span></GhostSlider
      >
      <p data-testid="after-float-slider">Text after the slider</p>
    </div>
  </section>

  <section aria-labelledby="geometry-title">
    <h2 id="geometry-title">Geometry</h2>
    <div class="geometry">
      <div v-for="item in geometry" :key="item.id" :dir="item.dir">
        <GhostSlider
          :class="item.orientation === 'vertical' ? 'tall' : 'scrubber'"
          :orientation="item.orientation"
          :aria-label="`Geometry ${item.id}`"
          :default-value="25"
          :data-testid="`slider-geometry-${item.id}`"
        />
      </div>
    </div>
  </section>
</template>

<style>
/* Ordinary author rules: one class each, no !important. */
.scrubber {
  block-size: 1.5rem;
  inline-size: 20rem;
}

.tall {
  block-size: 10rem;
  inline-size: 1.5rem;
}

@media (max-width: 30rem) {
  .scrubber-wide-only {
    display: none;
  }
}

.row {
  align-items: center;
  display: flex;
  gap: 1rem;
}

.geometry {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}

/* A tall float outside the slider, as an image beside a paragraph would be. */
.float-host {
  display: flow-root;
}

.tall-float {
  block-size: 300px;
  float: left;
  inline-size: 100px;
}

/* A short visible label, smaller than every slider box it sits in. */
.slot-label {
  display: block;
  font-size: 0.75rem;
  line-height: 1rem;
}

.ghost-slider [data-part='track'] {
  background: GrayText;
}

.ghost-slider [data-part='thumb'] {
  background: Highlight;
  block-size: 1rem;
  inline-size: 1rem;
}
</style>
