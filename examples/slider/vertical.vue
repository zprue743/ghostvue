<script setup lang="ts">
import { ref } from 'vue'

import { GhostSlider } from '@ghostvue/themes'

const level = ref(60)
</script>

<template>
  <GhostSlider
    v-model="level"
    orientation="vertical"
    aria-label="Channel gain"
    :min="0"
    :max="100"
    :value-text="`${level} percent`"
  />
  <!-- Fixed line-height avoids subpixel line-box drift in visual snapshots. -->
  <p style="margin: 0; line-height: var(--ghost-font-line-body, 1.25rem)">
    Gain {{ level }}%
  </p>
</template>
