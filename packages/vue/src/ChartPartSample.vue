<script setup lang="ts">
import type { partFill } from './chart-parts'

/*
 * Internal: the swatch next to a part's name in the table of GhostBulletChart
 * and GhostPieChart. It defines the pattern that the drawing uses.
 */
defineProps<{ fill: ReturnType<typeof partFill> }>()
</script>

<template>
  <svg
    data-part="sample"
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    v-bind="fill.attrs"
  >
    <pattern
      v-if="fill.tile"
      :id="fill.patternId"
      patternUnits="userSpaceOnUse"
      :width="fill.tile.size"
      :height="fill.tile.size"
    >
      <path v-bind="fill.tile.path" />
    </pattern>
    <path
      d="M0.5 0.5H15.5V15.5H0.5Z"
      :fill="fill.paint"
      stroke="currentColor"
    />
  </svg>
</template>
