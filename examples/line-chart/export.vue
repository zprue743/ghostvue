<script lang="ts">
import type { LineChartPoint, LineChartSeries } from '@ghostvue/vue'

/*
 * The CSV rules of the data table's export recipe (`data-table/csv-export`),
 * for the two arrays a chart already has. Plain TypeScript, so a test can read
 * the file back without a chart.
 */

/** A spreadsheet would run a label that starts with one of these. */
const guardFormula = (text: string) =>
  /^[=+\-@\t\r\n＝＋－＠]/.test(text) ? `'${text}` : text

/** RFC 4180 quoting, only when a field needs it. */
const quoteField = (field: string) =>
  /[",\r\n]/.test(field) ? `"${field.replaceAll('"', '""')}"` : field

/** One row per point and one column per series. A missing value stays empty. */
export function chartToCsv(
  heading: string,
  points: readonly LineChartPoint[],
  series: readonly LineChartSeries[],
): string {
  const columns = series.map(
    (entry) =>
      new Map(entry.values.map(({ pointKey, value }) => [pointKey, value])),
  )
  const rows = [
    [heading, ...series.map((entry) => entry.label)].map(guardFormula),
    ...points.map((point) => [
      guardFormula(point.label),
      // A number is data, so a minus sign stays as it is.
      ...columns.map((values) => {
        const value = values.get(point.key)
        return Number.isFinite(value) ? String(value) : ''
      }),
    ]),
  ]
  return rows.map((row) => `${row.map(quoteField).join(',')}\r\n`).join('')
}
</script>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostLineChart,
  chartToPng,
  chartToSvg,
  type LineChartExposed,
} from '@ghostvue/vue'

const weeks: LineChartPoint[] = Array.from({ length: 8 }, (_, i) => ({
  key: `week-${String(i + 1)}`,
  label: `Week ${String(i + 1)}`,
}))
// Week 5 was not counted, so it has no value.
const values = (numbers: readonly (number | undefined)[]) =>
  weeks.flatMap((week, i) => {
    const value = numbers[i]
    return value === undefined ? [] : [{ pointKey: week.key, value }]
  })
const series: LineChartSeries[] = [
  {
    key: 'opened',
    label: 'Opened',
    values: values([34, 41, 38, 52, undefined, 47, 39, 36]),
  },
  {
    key: 'closed',
    label: 'Closed, all teams',
    values: values([28, 36, 40, 44, undefined, 55, 48, 41]),
  },
]

const title = 'Support tickets by week'
const chart = useTemplateRef<LineChartExposed>('chart')
const hidden = ref<string[]>([])
const status = ref('')

function download(file: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  // After the browser has started to read the file.
  setTimeout(() => {
    URL.revokeObjectURL(link.href)
  }, 1000)
  status.value = `Saved ${name}.`
}

async function saveImage(type: 'svg' | 'png') {
  if (!chart.value) return
  try {
    download(
      type === 'png'
        ? await chartToPng(chart.value, { title })
        : new Blob([chartToSvg(chart.value, { title })], {
            type: 'image/svg+xml',
          }),
      `tickets.${type}`,
    )
  } catch {
    // Nothing is drawn while both series are hidden.
    status.value = 'There is no chart to save. Show a series first.'
  }
}

function saveCsv() {
  // The byte order mark tells a spreadsheet that the text is UTF-8.
  const text = `\uFEFF${chartToCsv('Week', weeks, series)}`
  download(new Blob([text], { type: 'text/csv;charset=utf-8' }), 'tickets.csv')
}
</script>

<template>
  <div class="chart-export">
    <figure class="line-chart-demo">
      <figcaption class="line-chart-demo__title">{{ title }}</figcaption>
      <GhostLineChart
        ref="chart"
        v-model:hidden-series="hidden"
        :label="title"
        :points="weeks"
        :series="series"
        interactive-legend
      />
    </figure>
    <div class="chart-export__actions" role="group" aria-label="Save the chart">
      <button type="button" @click="saveImage('svg')">Save as SVG</button>
      <button type="button" @click="saveImage('png')">Save as PNG</button>
      <button type="button" @click="saveCsv">Save numbers as CSV</button>
    </div>
    <p class="chart-export__status" role="status">{{ status }}</p>
  </div>
</template>

<style>
/*
 * Headless GhostLineChart draws every line and marker with currentColor and
 * ships positions, ARIA and state attributes only, so this sample brings its
 * own consumer CSS. It is unscoped on purpose so the block can be copied into
 * an app stylesheet as is; the `line-chart-demo` class keeps it from reaching
 * other charts. Every line chart example carries this same block
 * (tests/integration/line-chart-examples-styles.test.ts keeps the copies
 * identical), so copy it once per app.
 *
 * It reads only semantic tokens the GhostVue palettes define, so a themed page
 * follows the active palette and color mode, and falls back to CSS system
 * colors or fixed colors without a theme.
 *
 * The four series colors default to the themes' chart.series tokens, which
 * have at least 4.5:1 contrast against surface.bg and 3:1 against the next
 * series in every flagship palette and mode. Set the four custom properties to
 * use your app's own colors. A fifth series starts the colors again, and each
 * series' marker shape and dash pattern stay as the cue that needs no color.
 */

.line-chart-demo {
  --line-chart-demo-series-0: var(
    --ghost-chart-series-0,
    light-dark(#002c3c, #c2ebff)
  );
  --line-chart-demo-series-1: var(
    --ghost-chart-series-1,
    light-dark(#b06100, #bc6900)
  );
  --line-chart-demo-series-2: var(
    --ghost-chart-series-2,
    light-dark(#4e1500, #ffded2)
  );
  --line-chart-demo-series-3: var(
    --ghost-chart-series-3,
    light-dark(#2370ea, #2e79f5)
  );

  color: var(--ghost-surface-fg, CanvasText);
  container-type: inline-size;
  font-size: 0.875rem;
  margin: 0;
  max-inline-size: 60rem;
}

.line-chart-demo__title {
  font-weight: 600;
  margin-block-end: 0.5rem;
}

/* The plot's height comes from CSS; the chart measures it. A third of the
 * container's width, but never under 16rem. (aspect-ratio with a minimum
 * height would turn that minimum into a minimum width.) */
.line-chart-demo [data-part='plot'] {
  block-size: max(16rem, 33cqi);
}

.line-chart-demo [data-part='legend'] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  list-style: none;
  margin: 0 0 0.25rem;
  padding: 0;
}

.line-chart-demo [data-part='legend-item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.375rem;
}

/* With `interactive-legend` the items are toggle buttons. A hidden series is
 * struck through, so the state does not rest on a color. */
.line-chart-demo button[data-part='legend-item'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  cursor: pointer;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
}
.line-chart-demo [data-part='legend-item'][data-hidden] > svg {
  opacity: 0.4;
}
.line-chart-demo [data-part='legend-item'][data-hidden] > span {
  text-decoration: line-through;
}
@media (pointer: coarse) {
  .line-chart-demo button[data-part='legend-item'] {
    min-block-size: 2.75rem;
  }
}
/* The other series, while a legend button has the pointer or focus. */
.line-chart-demo [data-dimmed] {
  opacity: 0.25;
}

/* Series colors by index; marker shape and dash stay the redundant cue. */
.line-chart-demo :is([data-series-index='0'], [data-series-index='4']) {
  color: var(--line-chart-demo-series-0);
}
.line-chart-demo :is([data-series-index='1'], [data-series-index='5']) {
  color: var(--line-chart-demo-series-1);
}
.line-chart-demo :is([data-series-index='2'], [data-series-index='6']) {
  color: var(--line-chart-demo-series-2);
}
.line-chart-demo :is([data-series-index='3'], [data-series-index='7']) {
  color: var(--line-chart-demo-series-3);
}
.line-chart-demo [data-part='legend-item'] > span {
  color: var(--ghost-surface-fg, CanvasText);
}

.line-chart-demo [data-part='tick'],
.line-chart-demo [data-part='axis-title'] {
  fill: var(--ghost-text-muted, GrayText);
  font-size: 0.75rem;
}

.line-chart-demo [data-part='direct-label'] {
  font-size: 0.75rem;
  font-weight: 600;
}

/* Reference lines, bands and marked points are not series, so they take a
 * neutral text color. */
.line-chart-demo [data-reference-index] {
  color: var(--ghost-text-muted, GrayText);
}
/* Labels are drawn over the series. An outline in the surface color keeps them
 * readable where a line runs through. */
.line-chart-demo text[data-reference-index] {
  font-size: 0.75rem;
  stroke: var(--ghost-surface-bg, Canvas);
}

/* The focused cell's own box is the focus indicator: a ring around the
 * marker, or a column band for a missing value. */
.line-chart-demo [data-part='cell'] {
  border-radius: 999px;
}
.line-chart-demo [data-part='cell'][data-missing] {
  border-radius: 0.25rem;
}
.line-chart-demo [data-part='cell']:focus {
  outline: none;
}
.line-chart-demo [data-part='cell'][data-focus-visible] {
  box-shadow: 0 0 0 2px var(--ghost-focus-ring-color, Highlight);
}
.line-chart-demo [data-part='cell'][data-missing][data-focus-visible] {
  background: color-mix(
    in srgb,
    var(--ghost-focus-ring-color, Highlight) 12%,
    transparent
  );
}
.line-chart-demo [data-part='cell'][data-opened] {
  box-shadow: 0 0 0 2px currentColor;
}
/* Forced colors removes box-shadows and replaces backgrounds, which would
 * leave the opened and the focused cell with no indicator; draw them as
 * system-color outlines instead. The focus outline comes second so it wins
 * on a focused opened cell.
 *
 * The browser does not replace colors set on SVG parts, so a series color
 * the app sets, a fallback hex color or a muted tick fill would stay on the
 * forced background with too little contrast. Every series, reference line
 * and axis text uses the forced text color; marker shape and dash tell
 * series apart. */
@media (forced-colors: active) {
  .line-chart-demo [data-series-index],
  .line-chart-demo [data-reference-index] {
    color: CanvasText;
  }
  .line-chart-demo text[data-reference-index] {
    stroke: Canvas;
  }
  .line-chart-demo [data-part='tick'],
  .line-chart-demo [data-part='axis-title'] {
    fill: CanvasText;
  }
  .line-chart-demo [data-part='cell'][data-opened] {
    box-shadow: none;
    outline: 2px solid CanvasText;
  }
  .line-chart-demo [data-part='cell'][data-focus-visible] {
    box-shadow: none;
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.line-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
}

/* Large text in a narrow container wraps the readout, so its band is taller. */
@container (max-width: 16rem) {
  .line-chart-demo [data-part='root'] {
    --ghost-line-chart-readout-band-height: 4.25rem;
  }
}

/* The readout sits in its band above the plot and follows the guide line. */
.line-chart-demo [data-part='readout'] {
  background: var(--ghost-surface-bg, Canvas);
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.75rem;
  gap: 0 0.75rem;
  inset-block-start: 0.25rem;
  max-inline-size: calc(100% - 0.5rem);
  padding: 0.25rem 0.5rem;
  position: absolute;
  white-space: nowrap;
}
.line-chart-demo [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    var(--ghost-line-chart-readout-x),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    calc(100% - var(--ghost-line-chart-readout-x)),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='start'] {
  inset-inline-start: clamp(
    0.25rem,
    calc(100% - var(--ghost-line-chart-readout-x)),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-dir='rtl'] [data-part='readout'][data-side='end'] {
  inset-inline-end: clamp(
    0.25rem,
    var(--ghost-line-chart-readout-x),
    calc(100% - 16rem)
  );
}
.line-chart-demo [data-part='readout-heading'] {
  font-weight: 600;
}

.line-chart-demo [data-layout='narrow'] [data-part='readout'] {
  inset-inline: 0.25rem;
}

.line-chart-demo [data-part='table-toggle'],
.line-chart-demo [data-part='table-button'] {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.5rem;
  min-inline-size: 1.5rem;
  padding: 0.125rem 0.5rem;
}
.line-chart-demo [data-part='table-toggle'] {
  margin-block-start: 0.5rem;
}
.line-chart-demo [data-part='table-button'][data-opened] {
  font-weight: 600;
}
@media (pointer: coarse) {
  .line-chart-demo [data-part='table-button'] {
    min-block-size: 2.75rem;
    min-inline-size: 2.75rem;
  }
}

.line-chart-demo [data-part='table'] {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.line-chart-demo [data-part='table'] caption {
  font-weight: 600;
  text-align: start;
}
.line-chart-demo [data-part^='caption-reference-'] {
  display: block;
  font-weight: 400;
}
.line-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.line-chart-demo [data-part='empty'],
.line-chart-demo [data-part='all-hidden'] {
  padding: 2rem;
  text-align: center;
}
</style>

<style scoped>
.chart-export__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-start: 1rem;
}
.chart-export__actions button {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: var(--ghost-surface-fg, CanvasText);
  cursor: pointer;
  font: inherit;
  font-size: 0.875rem;
  min-block-size: 2rem;
  padding: 0.25rem 0.75rem;
}
.chart-export__status {
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.875rem;
  margin: 0.5rem 0 0;
  min-block-size: 1.5em;
}
@media (pointer: coarse) {
  .chart-export__actions button {
    min-block-size: 2.75rem;
  }
}
</style>
