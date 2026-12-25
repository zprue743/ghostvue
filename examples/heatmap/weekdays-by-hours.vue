<script setup lang="ts">
import {
  GhostHeatmap,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

const hours: LineChartPoint[] = Array.from({ length: 24 }, (_, hour) => ({
  key: String(hour),
  label: `${String(hour).padStart(2, '0')}:00`,
}))

/** Requests in each hour of the day, from 00:00. */
const day = (
  key: string,
  label: string,
  requests: string,
): LineChartSeries => ({
  key,
  label,
  // The dash is an hour that nobody measured, which is not the same as 0.
  values: requests.split(' ').flatMap((value, hour) => {
    return value === '-'
      ? []
      : [{ pointKey: String(hour), value: Number(value) }]
  }),
})

const weekdays = [
  day(
    'mon',
    'Monday',
    '9 6 4 3 5 12 38 96 184 251 288 296 262 270 301 287 243 176 118 84 61 42 27 15',
  ),
  day(
    'tue',
    'Tuesday',
    '11 7 - - 6 14 41 104 192 263 297 310 271 284 306 291 250 181 121 88 63 45 29 17',
  ),
  day(
    'wed',
    'Wednesday',
    '10 6 5 4 6 13 40 101 188 257 291 302 266 279 304 288 247 178 119 86 62 44 28 16',
  ),
  day(
    'thu',
    'Thursday',
    '12 8 5 4 7 15 42 103 190 259 294 305 268 281 303 285 241 174 116 85 64 46 30 18',
  ),
  day(
    'fri',
    'Friday',
    '13 8 6 4 6 13 37 92 171 232 259 263 224 229 238 207 158 109 78 60 49 40 31 24',
  ),
  day(
    'sat',
    'Saturday',
    '19 13 9 6 5 6 11 22 38 55 68 74 71 66 63 59 54 50 47 45 41 36 29 22',
  ),
  day(
    'sun',
    'Sunday',
    '17 12 8 5 4 0 8 16 29 44 57 63 61 58 56 55 57 60 62 58 47 33 21 13',
  ),
]
</script>

<template>
  <div class="heatmap-demo">
    <p>
      Requests come in on weekdays between 09:00 and 17:00. Friday ends earlier.
    </p>
    <GhostHeatmap
      label="Requests by weekday and hour"
      :points="hours"
      :series="weekdays"
      series-label="Weekday"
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
