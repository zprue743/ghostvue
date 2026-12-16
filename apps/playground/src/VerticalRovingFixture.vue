<script setup lang="ts">
/**
 * Test-only fixture for `/vertical-roving.html`: vertical
 * GhostSegmentedControl and GhostToggleGroup roots, so the keyboard e2e specs
 * can press ArrowDown / ArrowUp in a real browser.
 *
 * It is deliberately not a registered example. A vertical root renders
 * `aria-orientation` on `role="group"`, which axe reports as
 * `aria-allowed-attr`; that open question is recorded in both specs, and a
 * registered example would fail the example axe scan until it is decided.
 */
import { ref } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/vue'

const panel = ref('layers')
const alignment = ref('top')
</script>

<template>
  <h1>Vertical roving fixture</h1>
  <GhostSegmentedControl
    v-model="panel"
    orientation="vertical"
    aria-label="Side panel"
    class="stack"
  >
    <GhostSegmentedControlItem value="layers">Layers</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="assets">Assets</GhostSegmentedControlItem>
    <GhostSegmentedControlItem value="comments">
      Comments
    </GhostSegmentedControlItem>
  </GhostSegmentedControl>
  <GhostToggleGroup
    v-model="alignment"
    orientation="vertical"
    aria-label="Vertical alignment"
    class="stack"
  >
    <GhostToggleGroupItem value="top">Top</GhostToggleGroupItem>
    <GhostToggleGroupItem value="middle">Middle</GhostToggleGroupItem>
    <GhostToggleGroupItem value="bottom">Bottom</GhostToggleGroupItem>
  </GhostToggleGroup>
</template>

<style scoped>
.stack {
  display: inline-flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-inline-end: 2rem;
}
</style>
