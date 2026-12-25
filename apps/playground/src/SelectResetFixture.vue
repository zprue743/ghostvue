<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

/*
 * Test-only fixture for `/select-reset.html`: a required select with no
 * `default-value`, so a native reset proposes `undefined`. The parent accepts
 * it unless "Keep region on reset" is checked.
 */
const region = ref<string | undefined>('us-east')
const keepRegion = ref(false)

function updateRegion(next: string | undefined): void {
  if (next === undefined && keepRegion.value) return
  region.value = next
}
</script>

<template>
  <h1>Select reset</h1>
  <!-- Outside the form, so a native reset does not uncheck it. -->
  <label>
    <input
      v-model="keepRegion"
      type="checkbox"
      data-testid="select-reset-keep"
    />
    Keep region on reset
  </label>
  <form data-testid="select-reset-form" @submit.prevent>
    <GhostSelect
      :model-value="region"
      name="region"
      required
      placeholder="Choose a region"
      @update:model-value="updateRegion"
    >
      <GhostSelectTrigger
        data-testid="select-reset-trigger"
        aria-label="Region"
      >
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent data-testid="select-reset-content" :offset="6">
        <GhostSelectOption value="us-east">us-east</GhostSelectOption>
        <GhostSelectOption value="eu-west">eu-west</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <button type="reset" data-testid="select-reset-button">Reset</button>
  </form>
  <output data-testid="select-reset-model">{{ region ?? 'undefined' }}</output>
</template>
