<script setup lang="ts">
import { GhostButton, GhostSwitch } from '@ghostvue/themes'

/*
 * Browser fixture for themed GhostSwitch sizing. Each density section holds
 * one row per size with a GhostButton for the control height, then off, on,
 * disabled and labeled switches. The spec checks that the button host keeps
 * the control-size hit target while the painted track stays smaller.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const
const sizes = ['sm', 'md', 'lg'] as const
</script>

<template>
  <h1>Switch sizes</h1>

  <div class="matrix">
    <section
      v-for="density in densities"
      :key="density"
      class="density"
      :data-ghost-density="density"
      :aria-labelledby="`density-${density}-title`"
    >
      <h2 :id="`density-${density}-title`">{{ density }}</h2>
      <div
        v-for="size in sizes"
        :key="size"
        class="row"
        :data-testid="`row-${density}-${size}`"
      >
        <code>{{ size }}</code>
        <GhostButton :size="size" data-control="button">Save</GhostButton>
        <GhostSwitch
          :size="size"
          :aria-label="`${density} ${size} off`"
          data-control="off"
        />
        <GhostSwitch
          :size="size"
          default-value
          :aria-label="`${density} ${size} on`"
          data-control="on"
        />
        <GhostSwitch
          :size="size"
          default-value
          disabled
          :aria-label="`${density} ${size} disabled`"
        />
        <GhostSwitch :size="size" default-value>Email alerts</GhostSwitch>
      </div>
    </section>
  </div>
</template>

<style scoped>
h1 {
  font-size: 1rem;
  margin: 0 0 1rem;
}

.matrix {
  display: grid;
  gap: 2rem;
  grid-template-columns: repeat(3, max-content);
}

.density h2 {
  font-size: 0.875rem;
  margin: 0 0 0.75rem;
}

.row {
  align-items: center;
  display: flex;
  gap: 0.75rem;
  margin-block: 0.5rem;
}

.row code {
  font-size: 0.75rem;
  inline-size: 2ch;
}
</style>
