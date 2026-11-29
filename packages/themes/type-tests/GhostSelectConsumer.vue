<script setup lang="ts">
import { ref } from 'vue'

import { GhostSelect, GhostSelectTrigger, GhostSelectValue } from '../src'

// The themed root keeps the headless root's `multiple` inference (S6).
const region = ref<string | undefined>()
const labels = ref<string[]>(['bug'])

function onSingle(next: string | undefined): void {
  region.value = next
}

function onMultiple(next: string[]): void {
  labels.value = next
}
</script>

<template>
  <GhostSelect v-model="region" @update:model-value="onSingle">
    <GhostSelectTrigger aria-label="Region"
      ><GhostSelectValue
    /></GhostSelectTrigger>
  </GhostSelect>
  <GhostSelect default-value="us-east" />
  <GhostSelect v-model="labels" multiple @update:model-value="onMultiple" />
  <GhostSelect multiple :default-value="['bug']" />

  <!-- @vue-expect-error An array model needs `multiple`. -->
  <GhostSelect v-model="labels" />
  <!-- @vue-expect-error A multiple default is an array. -->
  <GhostSelect multiple default-value="bug" />
  <!-- @vue-expect-error A multiple root never emits a scalar. -->
  <GhostSelect multiple @update:model-value="onSingle" />
</template>
