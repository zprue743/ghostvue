<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostIcon,
  GhostPasswordInput,
} from '@ghostvue/themes'

// Your app's own artwork: a closed padlock while hidden, an open one while shown.
const locked = ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 8 0v3']
const unlocked = ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 7.5-2']
</script>

<template>
  <GhostField class="api-secret">
    <GhostFieldLabel>API secret</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostPasswordInput
        v-bind="field"
        :messages="{ toggle: 'Show API secret' }"
        autocomplete="off"
        default-value="example-secret-4f9a"
        readonly
        block
      >
        <template #toggle="{ revealed }">
          <GhostIcon :path="revealed ? unlocked : locked" />
        </template>
      </GhostPasswordInput>
    </GhostFieldControl>
  </GhostField>
</template>

<style scoped>
.api-secret {
  max-inline-size: 22rem;
}
</style>
