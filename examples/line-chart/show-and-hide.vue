<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuRadioGroup,
  GhostDropdownMenuRadioItem,
  GhostDropdownMenuTrigger,
  GhostLineChart,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Four teams on one chart. The legend hides and shows each of them, and the
 * menu shows one alone. Both change the same list of hidden keys, which the
 * application owns.
 */

const months: LineChartPoint[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
].map((label) => ({ key: label.toLowerCase(), label }))

function team(
  key: string,
  label: string,
  tickets: readonly number[],
): LineChartSeries {
  return {
    key,
    label,
    values: months.map((month, i) => ({
      pointKey: month.key,
      value: tickets[i] ?? 0,
    })),
  }
}

// Support answers about ten times as many tickets as the other teams.
const teams = [
  team('support', 'Support', [210, 224, 198, 240, 251, 236, 262, 270]),
  team('platform', 'Platform', [18, 22, 19, 25, 21, 28, 24, 30]),
  team('design', 'Design', [9, 7, 12, 10, 14, 11, 13, 12]),
  team('billing', 'Billing', [14, 16, 11, 9, 12, 17, 15, 19]),
]

const hidden = ref<string[]>([])

const only = computed({
  get: () => {
    const shown = teams.filter(({ key }) => !hidden.value.includes(key))
    return shown.length === 1 ? (shown[0]?.key ?? '') : ''
  },
  set: (key) => {
    hidden.value = key
      ? teams.map((entry) => entry.key).filter((other) => other !== key)
      : []
  },
})
</script>

<template>
  <figure class="line-chart-demo show-and-hide">
    <figcaption class="show-and-hide__header">
      <span class="line-chart-demo__title">Tickets answered by team</span>
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger class="show-and-hide__trigger">
          Show only
        </GhostDropdownMenuTrigger>
        <GhostDropdownMenuContent
          class="show-and-hide__menu"
          :offset="4"
          placement="bottom-end"
        >
          <GhostDropdownMenuRadioGroup v-model="only">
            <GhostDropdownMenuRadioItem value="">
              All teams
            </GhostDropdownMenuRadioItem>
            <GhostDropdownMenuRadioItem
              v-for="entry in teams"
              :key="entry.key"
              :value="entry.key"
            >
              {{ entry.label }}
            </GhostDropdownMenuRadioItem>
          </GhostDropdownMenuRadioGroup>
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>
    </figcaption>
    <GhostLineChart
      v-model:hidden-series="hidden"
      label="Tickets answered by team"
      :points="months"
      :series="teams"
      interactive-legend
    />
  </figure>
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
.show-and-hide__header {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
}
.show-and-hide__trigger {
  background: none;
  border: 1px solid var(--ghost-border-default, GrayText);
  border-radius: var(--ghost-radius-sm, 0.25rem);
  color: inherit;
  font: inherit;
  min-block-size: 1.75rem;
  padding: 0.125rem 0.5rem;
  white-space: nowrap;
}
.show-and-hide__trigger::after {
  content: '\25BE' / '';
  margin-inline-start: 0.375rem;
}
.show-and-hide__menu {
  background: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: 0.375rem;
  box-shadow: var(--ghost-elevation-3-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
  color: var(--ghost-surface-fg, CanvasText);
  font-size: 0.875rem;
  min-inline-size: 9rem;
  padding: 0.25rem;
  z-index: 50;
}
.show-and-hide__menu [data-part='radio-item'] {
  cursor: default;
  display: flex;
  padding-block: 0.375rem;
  padding-inline: 0.5rem 0.75rem;
}
.show-and-hide__menu [data-part='radio-item']::before {
  content: '';
  flex: none;
  inline-size: 1.25rem;
}
.show-and-hide__menu [data-part='radio-item'][data-state='checked']::before {
  content: '\2713' / '';
}
.show-and-hide__menu [data-part='radio-item']:focus {
  background: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
  /* Transparent until forced colors draws it in place of the fill. */
  outline: 2px solid transparent;
  outline-offset: -2px;
}
/* Four series need more lines in the readout than the other examples. */
@container (max-width: 30rem) {
  .show-and-hide [data-part='root'] {
    --ghost-line-chart-readout-band-height: 3.75rem;
  }
}
@container (max-width: 16rem) {
  .show-and-hide [data-part='root'] {
    --ghost-line-chart-readout-band-height: 6.25rem;
  }
}
@media (pointer: coarse) {
  .show-and-hide__trigger {
    min-block-size: 2.75rem;
  }
}
</style>
