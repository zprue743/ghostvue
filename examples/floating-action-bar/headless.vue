<script setup lang="ts">
import { shallowRef } from 'vue'

import { GhostButton, GhostFloatingActionBar } from '@ghostvue/vue'

const plants = ['Basil', 'Fern', 'Ivy', 'Mint', 'Rosemary', 'Sage', 'Thyme']
const selected = shallowRef<string[]>(['Fern'])
const watered = shallowRef('')

function water(): void {
  watered.value = `Watered: ${selected.value.join(', ')}`
  selected.value = []
}
</script>

<template>
  <div class="plants" role="region" aria-label="Plant care">
    <fieldset class="plants__list">
      <legend>Plants</legend>
      <label v-for="plant in plants" :key="plant">
        <input v-model="selected" type="checkbox" :value="plant" />
        {{ plant }}
      </label>
    </fieldset>
    <!-- Attributes such as class go to the bar. -->
    <GhostFloatingActionBar
      class="plants__bar"
      :open="selected.length > 0"
      label="Plant actions"
    >
      <template #summary>{{ selected.length }} selected</template>
      <GhostButton @click="water">Water</GhostButton>
      <GhostButton @click="selected = []">Clear selection</GhostButton>
    </GhostFloatingActionBar>
    <p v-if="watered">{{ watered }}</p>
  </div>
</template>

<style scoped>
.plants {
  block-size: 14rem;
  border: 1px solid;
  max-inline-size: 24rem;
  overflow-y: auto;
  padding: 0.75rem;
}

.plants__list {
  border: 0;
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
}

/* The component does not position the bar. Sticky keeps it in view. */
.plants__bar {
  align-items: center;
  background: Canvas;
  border: 1px solid;
  bottom: 0;
  color: CanvasText;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin-block-start: 0.75rem;
  padding: 0.5rem;
  position: sticky;
}

.plants__bar :deep([data-part='toolbar']) {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
