<script setup lang="ts">
// Narrowed `v-model` payloads under strict templates (the typing amendments of
// the slider, select and combobox specs). Each accepted row binds the ref type
// its payload narrows to. Each `@vue-expect-error` row binds a ref the payload
// cannot fit, so it must keep failing.
import { ref } from 'vue'

import {
  GhostCombobox as GhostHeadlessCombobox,
  GhostSelect as GhostHeadlessSelect,
  GhostSlider as GhostHeadlessSlider,
  type GhostComboboxValue,
  type GhostSelectModelValue,
  type GhostSliderValue,
} from '@ghostvue/vue'

import { GhostCombobox, GhostSelect, GhostSlider } from '../src/components'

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

const anyChoice = ref<GhostComboboxValue>()
const isMultiple = ref(false)
const themedCombobox = ref<InstanceType<typeof GhostCombobox> | null>(null)
themedCombobox.value?.focus()

function onLabels(value: string[]): void {
  labels.value = value
}

function onAnyChoice(value: GhostComboboxValue): void {
  anyChoice.value = value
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

  <!-- Combobox: the payload follows `multiple`. -->
  <GhostHeadlessCombobox v-model="maybeRegion" />
  <GhostCombobox v-model="maybeRegion" />
  <GhostHeadlessCombobox v-model="labels" multiple />
  <GhostCombobox v-model="labels" multiple />
  <GhostHeadlessCombobox v-model="anyChoice" :multiple="isMultiple" />
  <GhostCombobox v-model="anyChoice" :multiple="isMultiple" />
  <GhostHeadlessCombobox @update:model-value="onMaybeRegion" />
  <GhostCombobox @update:model-value="onMaybeRegion" />
  <GhostHeadlessCombobox multiple @update:model-value="onLabels" />
  <GhostCombobox multiple @update:model-value="onLabels" />

  <!-- Combobox: the wide ref and a wide handler keep compiling in every mode. -->
  <GhostHeadlessCombobox v-model="anyChoice" />
  <GhostCombobox v-model="anyChoice" />
  <GhostHeadlessCombobox v-model="anyChoice" multiple />
  <GhostCombobox v-model="anyChoice" multiple />
  <GhostHeadlessCombobox multiple @update:model-value="onAnyChoice" />
  <GhostCombobox multiple @update:model-value="onAnyChoice" />

  <!-- Combobox: the other models, listeners and the exposed handle still apply. -->
  <GhostCombobox
    ref="themedCombobox"
    v-model="labels"
    v-model:search="region"
    v-model:open="isMultiple"
    multiple
    name="labels"
    @search="onRegion($event.query)"
  />

  <!-- @vue-expect-error A form reset or a deselect can clear it. -->
  <GhostHeadlessCombobox v-model="region" />
  <!-- @vue-expect-error A form reset or a deselect can clear it. -->
  <GhostCombobox v-model="region" />
  <!-- @vue-expect-error `allow-deselect` can clear it whatever the default. -->
  <GhostHeadlessCombobox v-model="region" default-value="us-east" />
  <!-- @vue-expect-error `allow-deselect` can clear it whatever the default. -->
  <GhostCombobox v-model="region" default-value="us-east" />
  <!-- @vue-expect-error A multiple combobox emits an array. -->
  <GhostHeadlessCombobox v-model="maybeRegion" multiple />
  <!-- @vue-expect-error A multiple combobox emits an array. -->
  <GhostCombobox v-model="maybeRegion" multiple />
  <!-- @vue-expect-error Without `multiple` it emits a string. -->
  <GhostHeadlessCombobox v-model="labels" />
  <!-- @vue-expect-error Without `multiple` it emits a string. -->
  <GhostCombobox v-model="labels" />
  <!-- @vue-expect-error A bound `boolean` keeps the union. -->
  <GhostHeadlessCombobox v-model="labels" :multiple="isMultiple" />
  <!-- @vue-expect-error A bound `boolean` keeps the union. -->
  <GhostCombobox v-model="labels" :multiple="isMultiple" />
</template>
