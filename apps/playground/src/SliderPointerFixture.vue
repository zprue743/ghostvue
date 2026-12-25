<script setup lang="ts">
import { ref } from 'vue'

import { GhostSlider as ThemedSlider } from '@ghostvue/themes'
import { GhostSlider } from '@ghostvue/vue'

/*
 * Browser fixture for GhostSlider pointer input. The headless sliders get only
 * this file's CSS, which never sets `pointer-events`: the component alone must
 * let a press on the painted fill reach the track.
 *
 * The controlled sliders print every `update:modelValue` payload in order, so
 * a test sees repeated updates that the final value would hide.
 */
const amount = ref(5)
const amountUpdates = ref<number[]>([])

const band = ref<readonly [number, number]>([5, 85])
const bandUpdates = ref<(readonly [number, number])[]>([])

const stackedUpdates = ref<(readonly [number, number])[]>([])

/** Never applied: this parent declines every update. */
const declinedUpdates = ref<number[]>([])

/* Millisecond timestamps: one unit is the thirteenth significant digit. */
const POINT_MIN = 1_700_000_000_000
const point = ref(POINT_MIN)
const pointUpdates = ref<number[]>([])
</script>

<template>
  <h1>Slider pointer input</h1>

  <section aria-labelledby="controlled-title">
    <h2 id="controlled-title">Controlled</h2>
    <GhostSlider
      v-model="amount"
      class="pointer-slider"
      aria-label="Amount"
      data-testid="slider-controlled-single"
      @update:model-value="amountUpdates.push($event)"
    />
    <output data-testid="updates-controlled-single">{{
      JSON.stringify(amountUpdates)
    }}</output>
    <GhostSlider
      v-model="band"
      class="pointer-slider"
      aria-label="Band"
      range
      data-testid="slider-controlled-range"
      @update:model-value="bandUpdates.push($event)"
    />
    <output data-testid="updates-controlled-range">{{
      JSON.stringify(bandUpdates)
    }}</output>
    <GhostSlider
      class="pointer-slider"
      aria-label="Declined"
      :model-value="5"
      data-testid="slider-declined"
      @update:model-value="declinedUpdates.push($event)"
    />
    <output data-testid="updates-declined">{{
      JSON.stringify(declinedUpdates)
    }}</output>
    <GhostSlider
      class="pointer-slider"
      aria-label="Stacked"
      range
      :default-value="[50, 50]"
      data-testid="slider-stacked"
      @update:model-value="stackedUpdates.push($event)"
    />
    <output data-testid="updates-stacked">{{
      JSON.stringify(stackedUpdates)
    }}</output>
  </section>

  <section aria-labelledby="large-title">
    <h2 id="large-title">Large integers</h2>
    <form dir="ltr" data-testid="large-form">
      <GhostSlider
        v-model="point"
        class="pointer-slider"
        name="point"
        aria-label="Point"
        :min="POINT_MIN"
        :max="POINT_MIN + 100"
        :step="1"
        @update:model-value="pointUpdates.push($event)"
      />
    </form>
    <output data-testid="value-large">{{ point }}</output>
    <output data-testid="updates-large">{{
      JSON.stringify(pointUpdates)
    }}</output>
  </section>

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
    <fieldset disabled>
      <legend>Disabled group</legend>
      <GhostSlider
        class="pointer-slider"
        aria-label="In a disabled group"
        :default-value="60"
        data-testid="slider-disabled-fieldset"
      />
    </fieldset>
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
