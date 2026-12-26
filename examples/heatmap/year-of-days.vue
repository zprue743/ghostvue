<script setup lang="ts">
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
  <div class="heatmap-demo">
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

<style>
/*
 * GhostHeatmap ships a table, ARIA and state attributes and no colors, so this
 * sample brings its own CSS. It is unscoped so the block can be copied into an
 * app stylesheet as is. Every heatmap example carries this same block, so copy
 * it once per app.
 *
 * The shades are tokens of the GhostVue palettes, which are checked for text on
 * a shade and for neighboring shades. The fallbacks are the same values.
 */
.heatmap-demo {
  --heat-0: var(--ghost-chart-scale-0, light-dark(#d7e8fa, #12283e));
  --heat-1: var(--ghost-chart-scale-1, light-dark(#88b3e0, #204f7b));
  --heat-2: var(--ghost-chart-scale-2, light-dark(#3d86cc, #1e74bf));
  --heat-3: var(--ghost-chart-scale-3, light-dark(#005ea4, #5d9fe2));
  --heat-4: var(--ghost-chart-scale-4, light-dark(#003967, #aad1f9));
  --heat-0-text: var(--ghost-chart-scale-0-text, light-dark(#0f172a, #f8fafc));
  --heat-1-text: var(--ghost-chart-scale-1-text, light-dark(#0f172a, #f8fafc));
  --heat-2-text: var(--ghost-chart-scale-2-text, light-dark(#0f172a, #f8fafc));
  --heat-3-text: var(--ghost-chart-scale-3-text, light-dark(#f8fafc, #0f172a));
  --heat-4-text: var(--ghost-chart-scale-4-text, light-dark(#f8fafc, #0f172a));
  --heat-page: var(--ghost-surface-bg, Canvas);

  /* On a muted panel the faintest shade nearly blends in, so this is a card. */
  background: var(--heat-page);
  border-radius: var(--ghost-radius-md, 0.375rem);
  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  container-type: inline-size;
  max-inline-size: 60rem;
  padding: 0.75rem;
}

/* Fewer levels are spread over the shades, so the highest has the strongest. */
.heatmap-demo [data-level='0'] {
  --heat: var(--heat-0);
  --heat-text: var(--heat-0-text);
}
.heatmap-demo [data-level='1'] {
  --heat: var(--heat-1);
  --heat-text: var(--heat-1-text);
}
.heatmap-demo :is([data-level='2'], [data-level-count='3'] [data-level='1']) {
  --heat: var(--heat-2);
  --heat-text: var(--heat-2-text);
}
.heatmap-demo :is([data-level='3'], [data-level-count='4'] [data-level='2']) {
  --heat: var(--heat-3);
  --heat-text: var(--heat-3-text);
}
.heatmap-demo
  :is(
    [data-level='4'],
    [data-level-count='4'] [data-level='3'],
    [data-level-count='3'] [data-level='2'],
    [data-level-count='2'] [data-level='1'],
    [data-level-count='1'] [data-level='0']
  ) {
  --heat: var(--heat-4);
  --heat-text: var(--heat-4-text);
}

.heatmap-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.5rem;
  padding: 0;
}
.heatmap-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}
.heatmap-demo [data-part='legend-sample'] {
  background: var(--heat);
  block-size: 1rem;
  flex: none;
  inline-size: 1rem;
}

/* No gap between the band and the table, so a pointer can move onto the band. */
.heatmap-demo [data-part='readout-band'] {
  align-items: end;
  display: flex;
  min-block-size: 2rem;
}
.heatmap-demo [data-part='readout'] {
  font-weight: 600;
  padding-block: 0.25rem;
}

/* The space keeps the focus ring of a cell at the edge inside the scroller. */
.heatmap-demo [data-part='scroller'] {
  padding: 0.25rem;
}
.heatmap-demo [data-part='grid'] {
  border-collapse: separate;
  border-spacing: 0;
}
.heatmap-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

.heatmap-demo :is([data-part='column-header'], [data-part='row-header']) {
  border: 1px solid var(--heat-page);
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
  font-weight: 400;
  padding: 0.125rem 0.25rem;
  text-align: center;
  white-space: nowrap;
}
.heatmap-demo [data-part='row-header'],
.heatmap-demo [data-part='column-header']:first-child {
  background: var(--heat-page);
  inset-inline-start: -0.25rem;
  padding-inline: 0.25rem 0.5rem;
  position: sticky;
  text-align: start;
  z-index: 2;
}

/* With very large text on a phone the names would leave no room for a cell. */
@container (max-width: 12rem) {
  .heatmap-demo [data-part='row-header'],
  .heatmap-demo [data-part='column-header']:first-child {
    position: static;
  }
}

/* The line between two cells is the color of the page, so that a shade never
 * touches the next one. */
.heatmap-demo [data-part='cell'] {
  background: var(--heat);
  background-clip: padding-box;
  border: 1px solid var(--heat-page);
  box-sizing: border-box;
  color: var(--heat-text);
  font-variant-numeric: tabular-nums;
  padding: 0.375rem 0.5rem;
  text-align: center;
  white-space: nowrap;
}
.heatmap-demo [data-part='cell'][data-missing] {
  border: 1px dashed var(--ghost-text-muted, GrayText);
  color: var(--ghost-text-muted, GrayText);
}
.heatmap-demo [data-part='cell'][data-inspected] {
  box-shadow: inset 0 0 0 1px currentColor;
}
.heatmap-demo [data-part='cell'][data-opened] {
  box-shadow: inset 0 0 0 2px currentColor;
}
.heatmap-demo [data-part='cell']:focus {
  outline: none;
}
/* A ring with a gap, so it is seen next to every shade. */
.heatmap-demo [data-part='cell'][data-focus-visible] {
  box-shadow:
    0 0 0 1px var(--heat-page),
    0 0 0 3px var(--ghost-focus-ring-color, Highlight);
  position: relative;
  z-index: 1;
}

/* Many small cells: the numbers are in the line above the grid. */
.heatmap-demo
  [data-values='hidden']
  :is([data-part='cell'], [data-part='column-header']:not(:first-child)) {
  padding: 0;
}
.heatmap-demo [data-values='hidden'] [data-part='column-header'] {
  font-size: 0.625rem;
}

.heatmap-demo [data-part='empty'] {
  padding: 2rem;
  text-align: center;
}

/* Forced colors have no shades, and remove box shadows. */
@media (forced-colors: active) {
  .heatmap-demo :is([data-part='cell'], [data-part='legend-sample']) {
    border: 1px solid CanvasText;
  }
  .heatmap-demo [data-part='cell'][data-missing] {
    border: 1px dashed GrayText;
  }
  .heatmap-demo :is([data-part='column-header'], [data-part='row-header']) {
    color: CanvasText;
  }
  .heatmap-demo [data-part='cell'][data-opened] {
    outline: 2px solid CanvasText;
  }
  .heatmap-demo [data-part='cell'][data-focus-visible] {
    outline: 2px solid Highlight;
    outline-offset: 1px;
  }
}
</style>
