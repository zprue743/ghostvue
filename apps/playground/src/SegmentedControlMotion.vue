<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

/*
 * Browser fixture for the sliding highlight of the themed segmented control:
 * segments that come, go and swap places, and a control without a selection.
 */
const vertical = ref(false)
const segments = ref(['a', 'b', 'c', 'd'])
const selected = ref<string | undefined>()
</script>

<template>
  <h1>Segmented control motion</h1>
  <p>
    <button type="button" @click="vertical = !vertical">Turn</button>
    <button type="button" @click="selected = undefined">Clear</button>
    <button type="button" @click="segments = ['new', ...segments]">
      Insert first
    </button>
    <button type="button" @click="segments = segments.slice(2)">
      Remove two
    </button>
    <button type="button" @click="segments = [...segments].reverse()">
      Reverse
    </button>
  </p>
  <GhostSegmentedControl
    v-model="selected"
    class="motion-control"
    aria-label="Segments"
    :orientation="vertical ? 'vertical' : 'horizontal'"
  >
    <GhostSegmentedControlItem
      v-for="segment in segments"
      :key="segment"
      :value="segment"
    >
      Item {{ segment }}
    </GhostSegmentedControlItem>
  </GhostSegmentedControl>
</template>

<style>
.motion-control[data-orientation='horizontal'] {
  inline-size: 400px;
}
</style>
