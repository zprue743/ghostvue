<script setup lang="ts">
import '@ghostvue/themes/recipes/heatmap.css'

import {
  GhostHeatmap,
  type GhostHeatmapMessages,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * A year of days is a heatmap with weeks as columns and weekdays as rows. The
 * names say the date, because "Monday, W7" is not how anybody calls a day.
 */

interface Week extends LineChartPoint {
  /** Its Monday, as a UTC time. */
  readonly starts: number
}

const DAY = 24 * 60 * 60 * 1000
const firstMonday = Date.UTC(2024, 0, 1)
const yearEnd = Date.UTC(2025, 0, 1)

const weeks: Week[] = Array.from({ length: 53 }, (_, index) => ({
  key: String(index),
  label: String(index + 1),
  starts: firstMonday + index * 7 * DAY,
}))

/** Sample deployments. The week from April 8 was not recorded. */
function deployments(week: number, weekday: number): number | undefined {
  if (week === 14 || weeks[week] === undefined) return undefined
  if (firstMonday + (week * 7 + weekday) * DAY >= yearEnd) return undefined
  if (weekday > 4) return week % 9 === 4 ? 1 : 0
  const busier = Math.floor(week / 13)
  return ((week * 5 + weekday * 3) % 7) + busier
}

const weekdays: LineChartSeries[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
].map((label, weekday) => ({
  key: label,
  label,
  values: weeks.flatMap(({ key }, week) => {
    const value = deployments(week, weekday)
    return value === undefined ? [] : [{ pointKey: key, value }]
  }),
}))

const date = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeZone: 'UTC',
})

const messages: Partial<GhostHeatmapMessages> = {
  cellName: ({ seriesIndex, pointIndex }, text) =>
    `${date.format(firstMonday + (pointIndex * 7 + seriesIndex) * DAY)}: ${text}`,
}
</script>

<template>
  <div class="chart-page ghost-themed-scope">
    <p>Deployments in 2024 grew through the year and stopped on weekends.</p>
    <GhostHeatmap
      label="Deployments on each day of 2024"
      :points="weeks"
      :series="weekdays"
      series-label="Week"
      :show-values="false"
      :messages="messages"
    />
  </div>
</template>

<style scoped>
/* Only the page around the chart. The recipe has the look of the chart. */
.chart-page {
  background: var(--ghost-surface-bg, Canvas);
  border-radius: var(--ghost-radius-md, 0.375rem);
  color: var(--ghost-surface-fg, CanvasText);
  display: block;
  font-size: 0.875rem;
  max-inline-size: 60rem;
  padding: 0.75rem;
}
</style>
