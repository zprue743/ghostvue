<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'

import { computed, ref } from 'vue'

import { GhostButton, GhostSlider } from '@ghostvue/themes'
import {
  GhostLineChart,
  GhostVisuallyHidden,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * The chart has no zoom of its own. It draws the points it gets, so the app
 * passes the weeks of the chosen period and the values that belong to them.
 */

const LAST = 51
/** The shortest period, in weeks. One or two points would not make a line. */
const SHORTEST = 4

const dayName = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

// 52 weeks from Monday, January 5, 2026.
const weeks: LineChartPoint[] = Array.from({ length: LAST + 1 }, (_, i) => {
  const monday = new Date(Date.UTC(2026, 0, 5 + i * 7))
  return {
    key: monday.toISOString().slice(0, 10),
    label: dayName.format(monday),
  }
})

const orders: LineChartSeries[] = [
  line(
    'online',
    'Online',
    [
      212, 208, 221, 230, 226, 241, 238, 252, 260, 255, 268, 274, 301, 322, 296,
      281, 284, 290, 279, 287, 295, 288, 276, 270, 262, 258, 249, 243, 238, 246,
      251, 259, 272, 280, 291, 299, 294, 303, 312, 308, 321, 330, 338, 352, 371,
      402, 468, 521, 496, 455, 412, 318,
    ],
  ),
  line(
    'store',
    'In store',
    [
      148, 141, 139, 144, 150, 147, 152, 149, 155, 151, 158, 161, 170, 184, 172,
      160, 163, 159, 156, 164, 171, 176, 182, 188, 193, 197, 201, 199, 194, 190,
      183, 177, 168, 162, 158, 154, 157, 153, 150, 156, 159, 154, 160, 163, 169,
      178, 204, 233, 241, 262, 249, 171,
    ],
  ),
]

function line(
  key: string,
  label: string,
  counts: readonly number[],
): LineChartSeries {
  return {
    key,
    label,
    values: weeks.map((week, i) => ({
      pointKey: week.key,
      value: counts[i] ?? 0,
    })),
  }
}

/** First and last week shown, as positions in `weeks`. */
const shown = ref<readonly [number, number]>([0, LAST])
const status = ref('')

const points = computed(() => weeks.slice(shown.value[0], shown.value[1] + 1))
const series = computed(() =>
  orders.map((entry) => ({
    ...entry,
    values: entry.values.slice(shown.value[0], shown.value[1] + 1),
  })),
)

const weekName = (position: number) => weeks[position]?.label ?? ''
const period = computed(() => {
  const [first, last] = shown.value
  return `Weeks of ${weekName(first)} to ${weekName(last)}, ${String(last - first + 1)} of ${String(LAST + 1)} weeks`
})
const atStart = computed(() => shown.value[0] === 0)
const atEnd = computed(() => shown.value[1] === LAST)

/** Holds back the thumb that moved, so the period never gets too short. */
function dragTo([first, last]: readonly [number, number]): void {
  const [previousFirst, previousLast] = shown.value
  const gap = SHORTEST - 1
  shown.value =
    first === previousFirst
      ? [first, Math.max(last, first + gap)]
      : [Math.min(first, previousLast - gap), previousLast]
  // The thumb reads out its own week.
  status.value = ''
}

/** Moves by one whole period, and stops at the ends of the year. */
function move(direction: -1 | 1): void {
  const [first, last] = shown.value
  const length = last - first + 1
  const start = Math.min(
    Math.max(first + direction * length, 0),
    LAST + 1 - length,
  )
  show(start, start + length - 1)
}

function show(first: number, last: number): void {
  shown.value = [first, last]
  status.value = period.value
}
</script>

<template>
  <div class="ghost-themed-scope chart-zoom">
    <!-- A fixed y range, so a line keeps its height while the period changes. -->
    <GhostLineChart
      label="Orders by week"
      :points="points"
      :series="series"
      :y-domain="[0, 600]"
      x-label="Week"
      y-label="Orders"
    />
    <div class="chart-zoom__controls" role="group" aria-label="Period">
      <p class="chart-zoom__period">{{ period }}</p>
      <GhostSlider
        range
        :model-value="shown"
        :max="LAST"
        :format-value="weekName"
        aria-label="Week"
        :messages="{
          formatMinimumLabel: () => 'First week',
          formatMaximumLabel: () => 'Last week',
        }"
        :style="{ inlineSize: '100%' }"
        @update:model-value="dragTo"
      />
      <!--
        aria-disabled, not disabled: a disabled button would lose keyboard focus
        at the end of the year. The functions change nothing there.
      -->
      <div class="chart-zoom__buttons">
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          :aria-disabled="atStart ? 'true' : undefined"
          @click="move(-1)"
          >Earlier</GhostButton
        >
        <GhostButton
          variant="outline"
          tone="neutral"
          size="sm"
          :aria-disabled="atEnd ? 'true' : undefined"
          @click="move(1)"
          >Later</GhostButton
        >
        <GhostButton
          variant="ghost"
          tone="neutral"
          size="sm"
          :aria-disabled="atStart && atEnd ? 'true' : undefined"
          @click="show(0, LAST)"
          >Reset</GhostButton
        >
      </div>
      <GhostVisuallyHidden role="status">{{ status }}</GhostVisuallyHidden>
    </div>
  </div>
</template>

<style scoped>
.chart-zoom__controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ghost-space-gap-sm);
  margin-block-start: var(--ghost-space-gap-md);
}

.chart-zoom__period {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}

.chart-zoom__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.chart-zoom__buttons [aria-disabled='true'] {
  background-color: var(--ghost-action-disabled-bg);
  border-color: var(--ghost-action-disabled-border);
  color: var(--ghost-action-disabled-fg);
  cursor: not-allowed;
}

@media (forced-colors: active) {
  .chart-zoom__buttons [aria-disabled='true'] {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
