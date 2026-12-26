<script setup lang="ts">
/**
 * Test-only fixture for `/input-composition.html`: parents that change, shorten,
 * refuse or delay the text of a `GhostInput`, so browser specs can check them
 * while an input method composes.
 */
import { shallowRef } from 'vue'

import { GhostInput } from '@ghostvue/vue'

const upper = shallowRef('')
const short = shallowRef('')
const locked = shallowRef('')
const delayed = shallowRef('')
const updates = shallowRef<string[]>([])

function setUpper(text: string): void {
  updates.value = [...updates.value, text]
  upper.value = text.toUpperCase()
}

function setDelayed(text: string): void {
  window.setTimeout(() => {
    delayed.value = text.toUpperCase()
  }, 20)
}
</script>

<template>
  <h1>Input composition fixture</h1>
  <form aria-label="Texts">
    <label>
      Uppercase
      <GhostInput :model-value="upper" @update:model-value="setUpper" />
    </label>
    <output aria-label="Updates">{{ updates.join(',') }}</output>
    <label>
      At most two
      <GhostInput
        :model-value="short"
        @update:model-value="short = $event.slice(0, 2)"
      />
    </label>
    <label>
      Locked
      <GhostInput :model-value="locked" />
    </label>
    <label>
      Delayed
      <GhostInput :model-value="delayed" @update:model-value="setDelayed" />
    </label>
    <button type="button" @click="upper = 'replaced'">Replace</button>
  </form>
</template>
