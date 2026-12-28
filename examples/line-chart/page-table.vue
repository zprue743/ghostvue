<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'

import {
  GhostDataTable,
  GhostDataTablePreset,
  defineDataTableColumns,
} from '@ghostvue/themes'
import {
  GhostLineChart,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * The page has its own table, with a column that the chart does not draw. The
 * chart and the table read the same rows, so they cannot disagree.
 */

interface Week {
  /** The Monday, as an ISO date. Sorts by date and is the chart's point key. */
  start: string
  opened: number
  closed: number
  /** Open findings at the end of the week. */
  open: number
}

const weeks: readonly Week[] = [
  { start: '2027-01-04', opened: 14, closed: 9, open: 47 },
  { start: '2027-01-11', opened: 11, closed: 12, open: 46 },
  { start: '2027-01-18', opened: 17, closed: 10, open: 53 },
  { start: '2027-01-25', opened: 9, closed: 16, open: 46 },
  { start: '2027-02-01', opened: 8, closed: 19, open: 35 },
  { start: '2027-02-08', opened: 12, closed: 15, open: 32 },
  { start: '2027-02-15', opened: 6, closed: 13, open: 25 },
  { start: '2027-02-22', opened: 7, closed: 11, open: 21 },
]

const dayName = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const weekName = (start: string) => dayName.format(new Date(start))

const points: LineChartPoint[] = weeks.map(({ start }) => ({
  key: start,
  label: weekName(start),
}))
const series: LineChartSeries[] = [
  { key: 'opened', label: 'Opened', values: valuesOf('opened') },
  { key: 'closed', label: 'Closed', values: valuesOf('closed') },
]

function valuesOf(measure: 'opened' | 'closed') {
  return weeks.map((week) => ({ pointKey: week.start, value: week[measure] }))
}

const helper = defineDataTableColumns<Week>()
const columns = [
  helper.accessorKey('start', { header: 'Week' }),
  helper.accessorKey('opened', { header: 'Opened' }),
  helper.accessorKey('closed', { header: 'Closed' }),
  helper.accessorKey('open', { header: 'Still open' }),
]
</script>

<template>
  <section class="ghost-themed-scope findings-report">
    <h3 class="findings-report__title">Findings by week</h3>
    <!-- Says where the values are, because the chart has no button for them. -->
    <p class="findings-report__note">All values are in the table below.</p>
    <GhostLineChart
      label="Findings by week"
      :points="points"
      :series="series"
      values-table="none"
      x-label="Week"
      y-label="Findings"
    />
    <GhostDataTable
      :data="weeks"
      :columns="columns"
      :get-row-id="(week) => week.start"
      variant="card"
      size="sm"
      aria-label="Findings by week"
    >
      <GhostDataTablePreset
        :columns="columns"
        :show-global-filter="false"
        contain-horizontal
        scroll-label="Findings by week table"
      >
        <template #start="{ value }">{{ weekName(value) }}</template>
      </GhostDataTablePreset>
    </GhostDataTable>
  </section>
</template>

<style scoped>
.findings-report {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
}

.findings-report__title,
.findings-report__note {
  margin: 0;
}

.findings-report__title {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-lg);
}

.findings-report__note {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}
</style>
