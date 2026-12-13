<script setup lang="ts">
// Group 3: `v-model` onto a narrower ref than the component emits. A
// single-thumb slider and a single select that always holds a value are common
// consumer shapes. The select states its reset target with `default-value`:
// without one, a native form reset writes `undefined`.
import { ref } from 'vue'

import {
  GhostSelect as GhostHeadlessSelect,
  GhostSlider as GhostHeadlessSlider,
} from '@ghostvue/vue'

import { GhostSelect, GhostSlider } from '../src/components'

const volume = ref<number>(40)
const region = ref<string>('us-east')
</script>

<template>
  <GhostHeadlessSlider v-model="volume" />
  <GhostSlider v-model="volume" />
  <GhostHeadlessSelect v-model="region" default-value="us-east" />
  <GhostSelect v-model="region" default-value="us-east" />
</template>
