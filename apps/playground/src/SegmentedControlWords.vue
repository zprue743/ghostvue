<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/themes'

/*
 * Browser fixture for labels in a themed segmented control that is narrower
 * than it would like to be. Tests set the width of the box.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const
const labels = ref(['Requests', 'Latency', 'Errors', 'Past due'])
const shown = ref(true)
const grown = ref('Errors')
</script>

<template>
  <h1>Words in segmented controls</h1>
  <p>
    <button type="button" @click="labels = ['Transactions', 'A', 'B', 'C']">
      Longer word
    </button>
    <button
      type="button"
      @click="labels = ['payment_intent.partially_funded', 'A', 'B', 'C']"
    >
      Widest word
    </button>
    <button type="button" @click="shown = !shown">Show or hide</button>
  </p>
  <div class="words-box" data-testid="box">
    <div
      v-for="density in densities"
      :key="density"
      :data-ghost-density="density"
    >
      <GhostSegmentedControl
        v-for="size in sizes"
        :key="size"
        :size
        default-value="Past due"
        :aria-label="`${density} ${size}`"
      >
        <GhostSegmentedControlItem
          v-for="label in labels"
          :key="label"
          :value="label"
        >
          {{ label }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>
    <GhostSegmentedControl
      class="words-flex"
      default-value="Errors"
      aria-label="flex"
    >
      <GhostSegmentedControlItem
        v-for="label in labels"
        :key="label"
        :value="label"
      >
        {{ label }}
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <GhostSegmentedControl
      orientation="vertical"
      default-value="Latency"
      aria-label="vertical"
    >
      <GhostSegmentedControlItem
        v-for="label in labels"
        :key="label"
        :value="label"
      >
        {{ label }}
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <GhostToggleGroup type="multiple" aria-label="toggles">
      <GhostToggleGroupItem v-for="label in labels" :key="label" :value="label">
        {{ label }}
      </GhostToggleGroupItem>
    </GhostToggleGroup>
    <GhostSegmentedControl
      disabled
      default-value="Errors"
      aria-label="disabled"
    >
      <GhostSegmentedControlItem
        v-for="label in labels"
        :key="label"
        :value="label"
      >
        {{ label }}
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <GhostSegmentedControl v-model="grown" aria-label="grows">
      <GhostSegmentedControlItem
        v-for="label in ['Requests', 'Latency', 'Errors']"
        :key="label"
        :value="label"
      >
        {{ label }}{{ grown === label ? '(selected)' : '' }}
      </GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <div class="words-row">
      <GhostSegmentedControl default-value="Past due" aria-label="in a row">
        <GhostSegmentedControlItem
          v-for="label in labels"
          :key="label"
          :value="label"
        >
          {{ label }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>
    <div v-show="shown">
      <GhostSegmentedControl default-value="Past due" aria-label="hidden">
        <GhostSegmentedControlItem
          v-for="label in labels"
          :key="label"
          :value="label"
        >
          {{ label }}
        </GhostSegmentedControlItem>
      </GhostSegmentedControl>
    </div>
  </div>
</template>

<style>
.words-box {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}

.words-box > * {
  /* As in an app that breaks long words everywhere. */
  overflow-wrap: anywhere;
}

.words-flex,
.words-row {
  display: flex;
}
</style>
