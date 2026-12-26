<script setup lang="ts">
import { GhostMeter } from '@ghostvue/themes'

const sensors: { id: string; name: string; battery: number | null }[] = [
  { id: 'hall', name: 'Hallway sensor', battery: 86 },
  { id: 'attic', name: 'Attic sensor', battery: 34 },
  { id: 'garage', name: 'Garage sensor', battery: 9 },
  { id: 'cellar', name: 'Cellar sensor', battery: null },
]

function describe(battery: number): string {
  if (battery < 20) return `${String(battery)}%, replace now`
  if (battery < 50) return `${String(battery)}%, getting low`
  return `${String(battery)}%, good`
}
</script>

<template>
  <ul class="sensors">
    <li v-for="sensor in sensors" :key="sensor.id" class="sensors__item">
      <span :id="`meter-battery-${sensor.id}`" class="sensors__name">
        {{ sensor.name }}
      </span>
      <template v-if="sensor.battery !== null">
        <span class="sensors__text">{{ describe(sensor.battery) }}</span>
        <!-- `optimum` at the top of the range: more is better. -->
        <GhostMeter
          class="sensors__meter"
          :value="sensor.battery"
          :low="20"
          :high="50"
          :optimum="100"
          :value-text="describe(sensor.battery)"
          :aria-labelledby="`meter-battery-${sensor.id}`"
          size="sm"
        />
      </template>
      <!-- A missing reading is not 0%, so there is no meter for it. -->
      <span v-else class="sensors__text">Not reported yet</span>
    </li>
  </ul>
</template>

<style scoped>
.sensors {
  color: var(--ghost-text-default);
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-stack-md);
  inline-size: min(100%, 24rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

.sensors__item {
  display: grid;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  grid-template-columns: 1fr auto;
}

.sensors__name {
  font-weight: var(--ghost-type-weight-medium);
}

.sensors__text {
  color: var(--ghost-text-muted);
}

.sensors__meter {
  grid-column: 1 / -1;
}
</style>
