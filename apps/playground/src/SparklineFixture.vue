<script setup lang="ts">
import { GhostSparkline } from '@ghostvue/vue'

/*
 * Browser fixture for tests/e2e/ghost-sparkline.spec.ts: three sparklines
 * between two buttons, one of them a single dot, in black on white. The tests
 * set their size and read their pixels.
 */
</script>

<template>
  <h1>Sparkline fixture</h1>
  <button type="button">Before</button>
  <p><GhostSparkline label="Flat" :values="[5, 5, 5]" /></p>
  <p><GhostSparkline label="Lone" :values="[null, 5, null]" /></p>
  <p><GhostSparkline label="Rising" :values="[0, 0, 0, 0, 9]" /></p>
  <button type="button">After</button>
</template>

<style>
[data-ghost-sparkline] {
  background: white;
  color: black;
  display: inline-block;
  /* Room for the ends of a line and for half a dot. */
  padding: 10px;
}
[data-ghost-sparkline] [data-part='drawing'] {
  display: block;
}
</style>
