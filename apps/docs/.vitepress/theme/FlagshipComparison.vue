<script setup lang="ts">
import ThemePreviewPair from './ThemePreviewPair.vue'

/*
 * The four built-in themes side by side on the same small screen. Built as
 * its own component so the landing page's flagship comparison can reuse it
 * instead of drawing a second one.
 */
const flagships = [
  { theme: 'default', intent: 'Hand-authored baseline' },
  { theme: 'calm', intent: 'Refined enterprise' },
  { theme: 'vibrant', intent: 'Striking expressive' },
  { theme: 'mono', intent: 'Crisp monochrome' },
] as const
</script>

<template>
  <div class="flagship-comparison" data-testid="flagship-comparison">
    <ThemePreviewPair
      v-for="flagship in flagships"
      :key="flagship.theme"
      :theme="flagship.theme"
      :intent="flagship.intent"
    />
  </div>
</template>

<style>
.flagship-comparison {
  display: grid;
  gap: 1rem;
  /* Two columns in the doc column, four when the page is wide enough. */
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  margin: 1rem 0 1.5rem;
}
</style>
