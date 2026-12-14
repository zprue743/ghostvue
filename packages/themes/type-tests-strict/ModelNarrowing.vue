<script setup lang="ts">
// Narrowed `v-model` payloads under strict templates (slider and select
// narrowed v-model typing amendments). Each accepted row binds the ref type
// its payload narrows to. Each `@vue-expect-error` row binds a ref the payload
// cannot fit, so it must keep failing.
import { ref } from 'vue'

import {
  GhostSelect as GhostHeadlessSelect,
  GhostSlider as GhostHeadlessSlider,
  type GhostSelectModelValue,
  type GhostSliderValue,
} from '@ghostvue/vue'

import { GhostSelect, GhostSlider } from '../src/components'

const volume = ref<number>(40)
const bounds = ref<readonly [number, number]>([20, 80])
const anyShape = ref<GhostSliderValue>(40)
const isRange = ref(false)
// The themed export keeps a construct signature, so `InstanceType` resolves.
const themedSlider = ref<InstanceType<typeof GhostSlider> | null>(null)
themedSlider.value?.focus()

function onVolume(value: number): void {
  volume.value = value
}

function onBounds(value: readonly [number, number]): void {
  bounds.value = value
}

function onAnyShape(value: GhostSliderValue): void {
  anyShape.value = value
}

const region = ref<string>('us-east')
const maybeRegion = ref<string | undefined>('us-east')
const labels = ref<string[]>(['bug'])
const seed = ref<string | undefined>('us-east')

function onRegion(value: string): void {
  region.value = value
}

function onMaybeRegion(value: GhostSelectModelValue): void {
  maybeRegion.value = value
}
</script>

<template>
  <!-- Slider: the payload follows `range`. -->
  <GhostHeadlessSlider v-model="volume" aria-label="Volume" />
  <GhostSlider v-model="volume" aria-label="Volume" />
  <GhostHeadlessSlider v-model="bounds" range aria-label="Bounds" />
  <GhostSlider v-model="bounds" range aria-label="Bounds" />
  <GhostHeadlessSlider v-model="anyShape" :range="isRange" />
  <GhostSlider v-model="anyShape" :range="isRange" />
  <GhostHeadlessSlider @update:model-value="onVolume" />
  <GhostSlider @update:model-value="onVolume" />
  <GhostHeadlessSlider range @update:model-value="onBounds" />
  <GhostSlider range @update:model-value="onBounds" />

  <!-- Slider: the wide ref and a wide handler keep compiling in every mode. -->
  <GhostHeadlessSlider v-model="anyShape" />
  <GhostSlider v-model="anyShape" />
  <GhostHeadlessSlider v-model="anyShape" range />
  <GhostSlider v-model="anyShape" range />
  <GhostHeadlessSlider :range="isRange" @update:model-value="onAnyShape" />
  <GhostSlider :range="isRange" @update:model-value="onAnyShape" />

  <!-- Slider: themed props, native attributes and listeners still apply. -->
  <GhostSlider
    id="volume"
    ref="themedSlider"
    v-model="volume"
    size="sm"
    tone="danger"
    class="mixer"
    @focusin="onAnyShape(volume)"
  />

  <!-- @vue-expect-error A range slider emits a tuple, not a number. -->
  <GhostHeadlessSlider v-model="volume" range />
  <!-- @vue-expect-error A range slider emits a tuple, not a number. -->
  <GhostSlider v-model="volume" range />
  <!-- @vue-expect-error A bound `boolean` range keeps the union. -->
  <GhostHeadlessSlider v-model="volume" :range="isRange" />
  <!-- @vue-expect-error A bound `boolean` range keeps the union. -->
  <GhostSlider v-model="volume" :range="isRange" />

  <!-- Select: a string default-value narrows the scalar payload to string. -->
  <GhostHeadlessSelect v-model="region" default-value="us-east" />
  <GhostSelect v-model="region" default-value="us-east" />
  <GhostHeadlessSelect default-value="us-east" @update:model-value="onRegion" />
  <GhostSelect default-value="us-east" @update:model-value="onRegion" />

  <!-- Select: the wide ref keeps compiling in every row. -->
  <GhostHeadlessSelect v-model="maybeRegion" />
  <GhostSelect v-model="maybeRegion" />
  <GhostHeadlessSelect v-model="maybeRegion" default-value="us-east" />
  <GhostSelect v-model="maybeRegion" default-value="us-east" />
  <GhostHeadlessSelect v-model="maybeRegion" :default-value="seed" />
  <GhostSelect v-model="maybeRegion" :default-value="seed" />
  <GhostHeadlessSelect
    default-value="us-east"
    @update:model-value="onMaybeRegion"
  />
  <GhostSelect default-value="us-east" @update:model-value="onMaybeRegion" />

  <!-- Select: multiple mode is unchanged. -->
  <GhostHeadlessSelect v-model="labels" multiple />
  <GhostSelect v-model="labels" multiple />

  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostHeadlessSelect v-model="region" />
  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostSelect v-model="region" />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostHeadlessSelect v-model="region" :default-value="seed" />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostSelect v-model="region" :default-value="seed" />
</template>
