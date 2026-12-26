<script setup lang="ts">
import { GhostColorSwatch, GhostTable } from '@ghostvue/themes'

const calendars = [
  { name: 'Product launches', owner: 'Ana Silva', color: '#1d4ed8' },
  { name: 'Customer visits', owner: 'Marcus Lee', color: '#b45309' },
  { name: 'Office closed', owner: 'Priya Nair', color: '#15803d' },
]
const colorNames: Record<string, string> = {
  '#1d4ed8': 'Blue',
  '#b45309': 'Amber',
  '#15803d': 'Green',
}
</script>

<template>
  <GhostTable>
    <caption>
      Team calendars
    </caption>
    <thead>
      <tr>
        <th scope="col">Calendar</th>
        <th scope="col">Owner</th>
        <th scope="col">Color</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="calendar in calendars" :key="calendar.name">
        <th scope="row">{{ calendar.name }}</th>
        <td>{{ calendar.owner }}</td>
        <td>
          <!-- Nothing else in the cell names the color, so the swatch does. -->
          <GhostColorSwatch
            :color="calendar.color"
            :aria-label="`${colorNames[calendar.color]}, ${calendar.color}`"
          />
        </td>
      </tr>
    </tbody>
  </GhostTable>
</template>
