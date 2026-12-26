<script setup lang="ts">
import { ref } from 'vue'

import { GhostRadioGroup, GhostRadioGroupItem } from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other layouts and states. The defaults are what this sample renders.
 */
const { orientation = 'horizontal', disabled } = defineProps<{
  orientation?: 'horizontal' | 'vertical'
  disabled?: boolean
}>()

const density = ref('comfortable')
</script>

<template>
  <div class="ghost-theme">
    <GhostRadioGroup v-model="density" name="density" :orientation :disabled>
      <label>
        <GhostRadioGroupItem value="compact" />
        Compact
      </label>
      <label>
        <GhostRadioGroupItem value="comfortable" />
        Comfortable
      </label>
      <label>
        <GhostRadioGroupItem value="spacious" />
        Spacious
      </label>
    </GhostRadioGroup>
  </div>
</template>

<style scoped>
label {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
  margin-inline-end: 1rem;
}
</style>
