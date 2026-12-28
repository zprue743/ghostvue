<script setup lang="ts">
import '@ghostvue/themes/recipes/line-chart.css'

import { computed, ref, shallowRef } from 'vue'

import { GhostButton, GhostSlider } from '@ghostvue/themes'
import {
  GhostLineChart,
  GhostSparkline,
  GhostVisuallyHidden,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * The chart has no zoom of its own. It draws the points it gets, so the app
 * passes the weeks of the chosen period and the values that belong to them.
 */

/** The shortest period, in weeks. One or two points would not make a line. */
const SHORTEST = 4

interface Week extends LineChartPoint {
  online: number
  store: number
}

const dayName = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const online = [
  298, 341, 389, 276, 212, 208, 221, 230, 226, 241, 238, 252, 260, 255, 268,
  274, 301, 322, 296, 281, 284, 290, 279, 287, 295, 288, 276, 270, 262, 258,
  249, 243, 238, 246, 251, 259, 272, 280, 291, 299, 294, 303, 312, 308, 321,
  330, 338, 352, 371, 402, 468, 521, 496, 455, 412, 318, 246, 239, 251, 262,
]
const store = [
  187, 214, 236, 158, 148, 141, 139, 144, 150, 147, 152, 149, 155, 151, 158,
  161, 170, 184, 172, 160, 163, 159, 156, 164, 171, 176, 182, 188, 193, 197,
  201, 199, 194, 190, 183, 177, 168, 162, 158, 154, 157, 153, 150, 156, 159,
  154, 160, 163, 169, 178, 204, 233, 241, 262, 249, 171, 152, 149, 155, 158,
]

// 60 weeks from Monday, December 8, 2025.
const stored: readonly Week[] = online.map((count, i) => {
  const monday = new Date(Date.UTC(2025, 11, 8 + i * 7))
  return {
    key: monday.toISOString().slice(0, 10),
    label: dayName.format(monday),
    online: count,
    store: store[i] ?? 0,
  }
})

/** The weeks that are loaded: 2026 at first. */
const weeks = shallowRef<readonly Week[]>(stored.slice(4, 56))
const last = computed(() => weeks.value.length - 1)

/**
 * The chosen period by the keys of its first and last week, or `null` for
 * everything. Positions would point at other weeks as soon as weeks are added
 * or removed at the start.
 */
const chosen = ref<{ first: string; last: string } | null>(null)

/** First and last week shown, as positions in `weeks`. */
const shown = computed<readonly [number, number]>(() => {
  if (!chosen.value) return [0, last.value]
  const { first: firstKey, last: lastKey } = chosen.value
  // The keys are ISO dates, which sort as text. When a chosen week is gone,
  // the period starts or ends at the nearest week inside it.
  const from = weeks.value.findIndex((week) => week.key >= firstKey)
  const after = weeks.value.findIndex((week) => week.key > lastKey)
  const start = from === -1 ? last.value : from
  const end = after === -1 ? last.value : after - 1
  const gap = SHORTEST - 1
  const longEnough = Math.min(Math.max(end, start + gap), last.value)
  return [Math.max(Math.min(start, longEnough - gap), 0), longEnough]
})

const points = computed(() =>
  weeks.value.slice(shown.value[0], shown.value[1] + 1),
)
const series = computed<LineChartSeries[]>(() => [
  {
    key: 'online',
    label: 'Online',
    values: points.value.map((week) => ({
      pointKey: week.key,
      value: week.online,
    })),
  },
  {
    key: 'store',
    label: 'In store',
    values: points.value.map((week) => ({
      pointKey: week.key,
      value: week.store,
    })),
  },
])

const status = ref('')
const weekName = (position: number) => weeks.value[position]?.label ?? ''
const period = computed(() => {
  const [from, to] = shown.value
  return `Weeks of ${weekName(from)} to ${weekName(to)}, ${String(to - from + 1)} of ${String(weeks.value.length)} weeks`
})
const atStart = computed(() => shown.value[0] === 0)
const atEnd = computed(() => shown.value[1] === last.value)

/** The part of the overview that the chart shows, in percent of its width. */
const frame = computed(() => {
  const [from, to] = shown.value
  const percent = (steps: number) =>
    `${String((steps / Math.max(last.value, 1)) * 100)}%`
  return { insetInlineStart: percent(from), inlineSize: percent(to - from) }
})

function choose(from: number, to: number): void {
  const firstWeek = weeks.value[from]
  const lastWeek = weeks.value[to]
  // Everything stays everything when weeks are added later.
  const all = from === 0 && to === last.value
  chosen.value =
    all || !firstWeek || !lastWeek
      ? null
      : { first: firstWeek.key, last: lastWeek.key }
}

/** Holds back the thumb that moved, so the period never gets too short. */
function dragTo([from, to]: readonly [number, number]): void {
  const [previousFrom, previousTo] = shown.value
  const gap = SHORTEST - 1
  if (from === previousFrom) choose(from, Math.max(to, from + gap))
  else choose(Math.min(from, previousTo - gap), previousTo)
  // The thumb reads out its own week.
  status.value = ''
}

/** Moves by one whole period, and stops at the ends of the data. */
function move(direction: -1 | 1): void {
  const [from, to] = shown.value
  const length = to - from + 1
  const start = Math.min(
    Math.max(from + direction * length, 0),
    weeks.value.length - length,
  )
  choose(start, start + length - 1)
  status.value = period.value
}

function reset(): void {
  chosen.value = null
  status.value = period.value
}

/* ---------------------------------------------------------------------------
 * New data, as a page gets it that stays open. Only `weeks` changes.
 * ------------------------------------------------------------------------- */

const canAdd = computed(
  () =>
    weeks.value[0]?.key !== stored[0]?.key ||
    weeks.value.at(-1)?.key !== stored.at(-1)?.key,
)

/** One more week at each end, while there are any. */
function addWeeks(): void {
  const firstKey = weeks.value[0]?.key ?? ''
  const lastKey = weeks.value.at(-1)?.key ?? ''
  const older = stored.filter((week) => week.key < firstKey).slice(-1)
  const newer = stored.filter((week) => week.key > lastKey).slice(0, 1)
  weeks.value = [...older, ...weeks.value, ...newer]
  status.value = period.value
}

function removeFirstShown(): void {
  if (weeks.value.length <= SHORTEST) return
  const key = points.value[0]?.key
  weeks.value = weeks.value.filter((week) => week.key !== key)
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
      <!-- All weeks, with a frame around the ones in the chart above. -->
      <div class="chart-zoom__overview">
        <GhostSparkline
          label="All orders, every week"
          :values="weeks.map((week) => week.online + week.store)"
          class="chart-zoom__line"
        />
        <div class="chart-zoom__frame" :style="frame" />
      </div>
      <GhostSlider
        range
        :model-value="shown"
        :max="last"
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
        at the end of the data. The functions change nothing there.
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
          @click="reset"
          >Reset</GhostButton
        >
      </div>
      <GhostVisuallyHidden role="status">{{ status }}</GhostVisuallyHidden>
    </div>
    <div class="chart-zoom__buttons" role="group" aria-label="Data">
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        :aria-disabled="canAdd ? undefined : 'true'"
        @click="addWeeks"
        >Add a week at each end</GhostButton
      >
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        @click="removeFirstShown"
        >Remove the first week shown</GhostButton
      >
    </div>
  </div>
</template>

<style scoped>
.chart-zoom {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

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

.chart-zoom__overview {
  color: var(--ghost-text-muted);
  position: relative;
}

.chart-zoom__line {
  display: block;
}

.chart-zoom__line :deep([data-part='drawing']) {
  block-size: 2.5rem;
  display: block;
  inline-size: 100%;
}

.chart-zoom__frame {
  background-color: color-mix(
    in srgb,
    var(--ghost-action-primary-bg) 12%,
    transparent
  );
  border-inline: 2px solid var(--ghost-action-primary-bg);
  box-sizing: border-box;
  inset-block: 0;
  position: absolute;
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
  .chart-zoom__frame {
    border-color: Highlight;
  }

  .chart-zoom__buttons [aria-disabled='true'] {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
