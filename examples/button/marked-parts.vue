<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { GhostButton } from '@ghostvue/themes'

const syncing = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

function sync(): void {
  syncing.value = true
  resetTimer = setTimeout(() => {
    syncing.value = false
  }, 2000)
}

onBeforeUnmount(() => {
  clearTimeout(resetTimer)
})
</script>

<template>
  <!--
    The slot is a row: an icon before the text leads, one after it trails.
    While loading, the theme hides all of it except the loading indicator.
  -->
  <GhostButton
    class="sync"
    variant="outline"
    tone="neutral"
    :loading="syncing"
    @click="sync"
  >
    <svg data-part="icon" aria-hidden="true" viewBox="0 0 16 16">
      <rect x="2" y="3" width="12" height="11" rx="2" fill="#0f9d74" />
      <path
        d="M2 6.5h12M5 1.5v3M11 1.5v3"
        stroke="#0b5f47"
        stroke-width="1.5"
      />
    </svg>
    Sync calendar
    <svg data-part="icon" aria-hidden="true" viewBox="0 0 16 16">
      <path
        d="M6 3.5 10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      />
    </svg>
    <span v-if="syncing" data-part="loading-indicator" aria-hidden="true">
      <svg class="dots" viewBox="0 0 16 16" fill="currentColor">
        <circle cx="2.5" cy="8" r="1.75" />
        <circle cx="8" cy="8" r="1.75" />
        <circle cx="13.5" cy="8" r="1.75" />
      </svg>
    </span>
  </GhostButton>
</template>

<style scoped>
.dots {
  display: block;
}

.dots circle {
  animation: dot 1.2s ease-in-out infinite;
}

.dots circle:nth-child(2) {
  animation-delay: 0.15s;
}

.dots circle:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes dot {
  50% {
    opacity: 0.3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dots circle {
    animation: none;
  }
}
</style>
