<script setup lang="ts">
import { ref } from 'vue'

import { GhostTextarea, type GhostTextareaSize } from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other states. The defaults are what this sample renders.
 */
const {
  size = 'lg',
  disabled,
  invalid,
} = defineProps<{
  size?: GhostTextareaSize
  disabled?: boolean
  invalid?: boolean
}>()

const bio = ref('')
</script>

<template>
  <div class="stack">
    <label for="themed-bio">Bio</label>
    <GhostTextarea
      id="themed-bio"
      v-model="bio"
      :size
      :disabled
      :invalid
      placeholder="A short bio"
    />
  </div>
</template>

<style scoped>
.stack {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}
</style>
