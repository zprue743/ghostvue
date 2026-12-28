<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'

import {
  GhostLineChart,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Every value leads to the findings of its week. Here they are a list on the
 * same page. An app with a page for each week gives that page's address and
 * calls `router.push` in `open`.
 */

interface Week {
  readonly key: string
  readonly label: string
  readonly findings: readonly string[]
}

const weeks: readonly Week[] = [
  {
    key: '2027-W01',
    label: 'Jan 4',
    findings: ['Expired certificate', 'Open storage bucket'],
  },
  {
    key: '2027-W02',
    label: 'Jan 11',
    findings: ['Unused admin account', 'Weak password rule', 'Old web server'],
  },
  { key: '2027-W03', label: 'Jan 18', findings: ['Key in a build log'] },
  {
    key: '2027-W04',
    label: 'Jan 25',
    findings: [
      'Missing rate limit',
      'Debug page in production',
      'Shared account',
      'No backup test',
    ],
  },
]

const points: readonly LineChartPoint[] = weeks
const series: readonly LineChartSeries[] = [
  {
    key: 'closed',
    label: 'Closed',
    values: weeks.map(({ key, findings }) => ({
      pointKey: key,
      value: findings.length,
    })),
  },
]

const weekId = (key: string) => `findings-${key}`
// The links in the table and a press in the plot go to the same address.
const weekHref = (key: string) => `#${weekId(key)}`

function open(key: string): void {
  window.location.hash = weekHref(key)
}
</script>

<template>
  <section class="ghost-themed-scope closed-findings">
    <h2 class="closed-findings__title">Findings closed by week</h2>
    <GhostLineChart
      label="Findings closed by week"
      :points="points"
      :series="series"
      activatable
      default-values-table-open
      :get-value-href="({ pointKey }) => weekHref(pointKey)"
      x-label="Week"
      y-label="Findings"
      @activate="({ pointKey }) => open(pointKey)"
    />
    <ul class="closed-findings__weeks">
      <li v-for="week in weeks" :id="weekId(week.key)" :key="week.key">
        <strong>{{ week.label }}</strong>
        <ul>
          <li v-for="finding in week.findings" :key="finding">{{ finding }}</li>
        </ul>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.closed-findings {
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: minmax(0, 1fr);
}

.closed-findings__title {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-lg);
  margin: 0;
}

.closed-findings__weeks {
  color: var(--ghost-surface-fg);
  display: grid;
  gap: var(--ghost-space-gap-md);
  grid-template-columns: repeat(auto-fit, minmax(min(12rem, 100%), 1fr));
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
