<script setup lang="ts">
import { GhostProgress } from '@ghostvue/vue'
</script>

<template>
  <GhostProgress label="Preparing export" />
</template>

<style scoped>
.ghost-progress {
  background: Canvas;
  block-size: 0.5rem;
  border: 1px solid GrayText;
  border-radius: 999px;
  inline-size: min(100%, 24rem);
  overflow: hidden;
}

/* The indicator renders inside GhostProgress, so scoped CSS needs :deep(). */
.ghost-progress :deep([data-part='indicator']) {
  background: CanvasText;
  block-size: 100%;
}

.ghost-progress[data-state='indeterminate'] :deep([data-part='indicator']) {
  animation: progress-sweep 1.4s ease-in-out infinite;
  inline-size: 40%;
}

/* A logical margin sweeps from start to end in both writing directions. */
@keyframes progress-sweep {
  from {
    margin-inline-start: -40%;
  }

  to {
    margin-inline-start: 100%;
  }
}

/* Nothing travels here: a full bar fades, and stays clear of the background. */
@media (prefers-reduced-motion: reduce) {
  .ghost-progress[data-state='indeterminate'] :deep([data-part='indicator']) {
    animation: progress-pulse 1.4s ease-in-out infinite;
    inline-size: 100%;
  }
}

@keyframes progress-pulse {
  50% {
    opacity: 0.6;
  }
}
</style>
