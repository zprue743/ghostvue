<script setup lang="ts">
import {
  GhostBulletChart,
  type GhostBulletChartMessages,
  type GhostBulletChartProps,
  type GhostBulletChartRange,
  type GhostBulletChartSegment,
  type GhostBulletChartTarget,
} from '../src'

import { markUsed } from './mark-used'

// Readonly data with a missing value, as it comes from a store.
const segments = [
  { key: 'platform', label: 'Platform', value: 18, pattern: 'dots' },
  { key: 'design', label: 'Design', value: null },
  { key: 'support', label: 'Support', value: undefined },
] as const satisfies readonly GhostBulletChartSegment[]
const target: GhostBulletChartTarget = { label: 'Goal', value: 40 }
const ranges: readonly GhostBulletChartRange[] = [{ to: 30, label: 'Fair' }]
const messages: Partial<GhostBulletChartMessages> = {
  remaining: (value) => `${value} left`,
  comparison: ({ label }) => label,
}
const props: GhostBulletChartProps = { label: 'Closed', segments, target }

markUsed(props)
</script>

<template>
  <GhostBulletChart label="Closed" :segments="segments" />
  <GhostBulletChart
    id="closed"
    class="closed"
    label="Closed"
    details="hidden"
    :segments="segments"
    :target="target"
    :ranges="ranges"
    :max="50"
    :format-value="(value) => value.toFixed(1)"
    :messages="messages"
    locale="de-DE"
    dir="rtl"
  >
    <template #empty>Nothing yet</template>
  </GhostBulletChart>
  <!-- @vue-expect-error The label is required: it is the table's caption. -->
  <GhostBulletChart :segments="segments" />
  <!-- @vue-expect-error A target needs a label for its row. -->
  <GhostBulletChart
    label="Closed"
    :segments="segments"
    :target="{ value: 1 }"
  />
</template>
