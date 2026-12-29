<script setup lang="ts">
/*
 * The KPI tiles are laid out by the opt-in layout recipe
 * (`data-layout="grid"`) and use the themed GhostCard and GhostBadge, which
 * theme themselves; the chart and drill-down stay headless.
 */
import '@ghostvue/themes/recipes/layout.css'
import { computed, nextTick, ref, shallowRef, useId } from 'vue'

import { GhostBadge, GhostCard } from '@ghostvue/themes'
import {
  GhostButton,
  GhostDataTable,
  GhostDataTablePreset,
  GhostInlineAlert,
  GhostLineChart,
  defineDataTableColumns,
  type LineChartActivation,
  type LineChartExposed,
  type LineChartPoint,
  type LineChartSeries,
} from '@ghostvue/vue'

/*
 * Weekly issue closures by team, with drill-down. The chart shows counts the
 * application grouped from its issue source; activating a value hands back
 * the team and week keys and the value the chart showed. The application
 * resolves the matching issues itself, under its own filter, and returns
 * focus to the value with focusPoint.
 */

type Team = 'platform' | 'design'
type Label = 'bug' | 'feature'

interface Issue {
  readonly id: string
  readonly team: Team
  readonly closedWeek: string
  readonly labels: readonly Label[]
  readonly title: string
}

interface Week extends LineChartPoint {
  readonly description: string
}

interface TeamSeries extends LineChartSeries {
  readonly team: Team
}

// ---- Data -------------------------------------------------------------------

const dayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const DAY = 24 * 60 * 60 * 1000
const firstMonday = Date.UTC(2027, 0, 4)

// The 52 ISO weeks of 2027, labeled with their Monday-to-Sunday dates.
const weeks: Week[] = Array.from({ length: 52 }, (_, i) => {
  const start = firstMonday + i * 7 * DAY
  return {
    key: `2027-W${String(i + 1).padStart(2, '0')}`,
    label: `Week ${String(i + 1)}`,
    description: `${dayFormat.format(start)} to ${dayFormat.format(start + 6 * DAY)}`,
  }
})

const teams: { key: Team; label: string }[] = [
  { key: 'platform', label: 'Platform' },
  { key: 'design', label: 'Design' },
]

// Closed bugs per team and week. Platform closed nothing on record in week 3
// (no entry, so the chart shows a gap); weeks 5 and 6 tie.
const firstWeeks: Record<Team, readonly (number | undefined)[]> = {
  platform: [4, 5, undefined, 6, 3, 0],
  design: [2, 1, 3, 0, 3, 0],
}
function bugCount(team: Team, week: number): number | undefined {
  const fixed = firstWeeks[team]
  if (week <= fixed.length) return fixed[week - 1]
  return team === 'platform' ? (week * 7) % 15 : (week * 11 + 3) % 15
}

const titles = [
  'Fix login redirect loop',
  'Login form loses focus',
  'Crash when exporting reports',
  'Stale cache after deploy',
  'Login button misaligned on mobile',
  'Timezone shift in due dates',
]

function seedIssues(): Issue[] {
  const issues: Issue[] = []
  let next = 2000
  for (const team of teams) {
    weeks.forEach((week, i) => {
      const count = bugCount(team.key, i + 1)
      if (count === undefined) return
      for (let n = 0; n < count; n++) {
        // Platform's week 4 bugs are GV-1041 to GV-1046.
        const id =
          team.key === 'platform' && i === 3
            ? `GV-${String(1041 + n)}`
            : `GV-${String(next++)}`
        issues.push({
          id,
          team: team.key,
          closedWeek: week.key,
          labels: ['bug'],
          title: titles[n % titles.length] ?? 'Untitled',
        })
      }
      // One feature per team and week, so the filter changes the chart.
      issues.push({
        id: `GV-${String(next++)}`,
        team: team.key,
        closedWeek: week.key,
        labels: ['feature'],
        title: 'Ship requested improvement',
      })
    })
  }
  return issues
}

// The issue source. The chart's counts are a snapshot of it; it can change
// after charting, as when GV-1047 closes below.
const source = shallowRef<Issue[]>(seedIssues())
const filter = ref<Label>('bug')

const filterLabels: Record<Label, string> = { bug: 'Bugs', feature: 'Features' }

function chartSeries(issues: readonly Issue[], label: Label): TeamSeries[] {
  return teams.map((team) => {
    const counts = new Map<string, number>()
    for (const issue of issues) {
      if (issue.team !== team.key || !issue.labels.includes(label)) continue
      counts.set(issue.closedWeek, (counts.get(issue.closedWeek) ?? 0) + 1)
    }
    return {
      key: team.key,
      label: team.label,
      team: team.key,
      // Weeks without a record stay missing rather than becoming zero, except
      // where the source reports a measured zero (week 4 for Design).
      values: weeks.flatMap((week, i) => {
        const value = counts.get(week.key)
        if (value !== undefined) return [{ pointKey: week.key, value }]
        return label === 'bug' && bugCount(team.key, i + 1) === 0
          ? [{ pointKey: week.key, value: 0 }]
          : []
      }),
    }
  })
}

const series = shallowRef<TeamSeries[]>(chartSeries(source.value, filter.value))

// "Chart an empty response" stands in for a source that returned nothing, so
// the chart shows its empty state and every tile says "No data".
const emptyResponse = ref(false)

function reloadChart(): void {
  series.value = emptyResponse.value
    ? []
    : chartSeries(source.value, filter.value)
}

// ---- KPI tiles --------------------------------------------------------------

/*
 * "Did it change?" for the latest complete week, composed from shipped parts:
 * a themed GhostCard per tile, a heading, text and a GhostBadge
 * (docs/plans/analytics-charts.md, recommendation step 1). Tiles read the same
 * charted series as the line chart, so they change only when it reloads.
 *
 * - Reading order is label, value, delta, in DOM order. Tiles hold no
 *   controls, so they add no Tab stops.
 * - The delta is text with its direction and comparison period ("Down 3 from
 *   Week 3"). The badge color and arrow repeat it and never carry it alone.
 * - A missing current value reads "No data", never 0, and gets no delta. A
 *   missing previous value makes the delta "Not comparable". A measured zero
 *   stays 0.
 * - The tone is the app's judgment for this metric: more closures are good.
 *   A metric such as opened bugs would pass `goodWhen: 'down'`, so the same
 *   sign gets the opposite tone.
 */

// Week 4 (index 3) is the latest complete week in this fixture.
const latestWeek = 3

type Tone = 'success' | 'warning' | 'neutral'

/** Which direction is good news for a metric. The app decides, per tile. */
type GoodWhen = 'up' | 'down'

interface Tile {
  readonly key: string
  readonly label: string
  /** Display text: a formatted number, or "No data". */
  readonly value: string
  /** Follows a measured value ("bugs closed"); absent for "No data". */
  readonly unit: string | undefined
  readonly delta:
    | { readonly text: string; readonly tone: Tone; readonly arrow: string }
    | undefined
}

const numberFormat = new Intl.NumberFormat('en-US')
const nouns: Record<Label, readonly [string, string]> = {
  bug: ['bug', 'bugs'],
  feature: ['feature', 'features'],
}

function valueAt(
  entry: TeamSeries | undefined,
  week: number,
): number | undefined {
  const pointKey = weeks[week]?.key
  return entry?.values.find((value) => value.pointKey === pointKey)?.value
}

function buildTile(options: {
  key: string
  label: string
  current: number | undefined
  previous: number | undefined
  /** Ends "Not comparable: Week 3 …" when `previous` is missing. */
  missingBefore: string
  goodWhen: GoodWhen
}): Tile {
  const { key, current, previous, goodWhen } = options
  const label = `${options.label}, ${weeks[latestWeek]?.label ?? ''}`
  const period = weeks[latestWeek - 1]?.label ?? 'the previous week'
  if (current === undefined) {
    return { key, label, value: 'No data', unit: undefined, delta: undefined }
  }
  const [one, many] = nouns[filter.value]
  const unit = `${current === 1 ? one : many} closed`
  const value = numberFormat.format(current)
  if (previous === undefined) {
    const text = `Not comparable: ${period} ${options.missingBefore}`
    return {
      key,
      label,
      value,
      unit,
      delta: { text, tone: 'neutral', arrow: '' },
    }
  }
  const change = current - previous
  if (change === 0) {
    const text = `No change from ${period}`
    return {
      key,
      label,
      value,
      unit,
      delta: { text, tone: 'neutral', arrow: '' },
    }
  }
  const up = change > 0
  return {
    key,
    label,
    value,
    unit,
    delta: {
      text: `${up ? 'Up' : 'Down'} ${numberFormat.format(Math.abs(change))} from ${period}`,
      // The metric's meaning picks the tone; the sign alone cannot.
      tone: up === (goodWhen === 'up') ? 'success' : 'warning',
      arrow: up ? '▲' : '▼',
    },
  }
}

const tiles = computed<Tile[]>(() => {
  const byTeam = teams.map((team) => {
    const entry = series.value.find((item) => item.team === team.key)
    return {
      team,
      current: valueAt(entry, latestWeek),
      previous: valueAt(entry, latestWeek - 1),
    }
  })
  // More closures is good news for every tile here.
  const perTeam = byTeam.map(({ team, current, previous }) =>
    buildTile({
      key: team.key,
      label: team.label,
      current,
      previous,
      missingBefore: 'has no data',
      goodWhen: 'up',
    }),
  )
  // A total over an incomplete week would understate it, so the total needs
  // every team in both weeks and names the teams that are missing.
  const missingNow = byTeam.some((row) => row.current === undefined)
  const missingBefore = byTeam
    .filter((row) => row.previous === undefined)
    .map((row) => row.team.label)
  const sum = (pick: (row: (typeof byTeam)[number]) => number | undefined) =>
    byTeam.reduce((total, row) => total + (pick(row) ?? 0), 0)
  const total = buildTile({
    key: 'total',
    label: 'Both teams',
    current: missingNow ? undefined : sum((row) => row.current),
    previous: missingBefore.length > 0 ? undefined : sum((row) => row.previous),
    missingBefore: `is missing ${missingBefore.join(' and ')}`,
    goodWhen: 'up',
  })
  return [...perTeam, total]
})

// ---- Simulated server --------------------------------------------------------

const slowResponses = ref(false)
const failNextRequest = ref(false)

/** One page of matches, two records at a time, like a paged API. */
function fetchPage(
  query: { team: Team; week: string; label: Label },
  cursor: number,
): Promise<{ records: Issue[]; next: number | undefined }> {
  const fail = failNextRequest.value
  failNextRequest.value = false
  const delay = slowResponses.value ? 800 : 60
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fail) {
        reject(new Error('Network error'))
        return
      }
      const matches = source.value.filter(
        (issue) =>
          issue.team === query.team &&
          issue.closedWeek === query.week &&
          issue.labels.includes(query.label),
      )
      const end = cursor + 2
      resolve({
        records: matches.slice(cursor, end),
        next: end < matches.length ? end : undefined,
      })
    }, delay)
  })
}

async function fetchAll(query: {
  team: Team
  week: string
  label: Label
}): Promise<Issue[]> {
  const records: Issue[] = []
  let cursor: number | undefined = 0
  while (cursor !== undefined) {
    const page = await fetchPage(query, cursor)
    records.push(...page.records)
    cursor = page.next
  }
  return records
}

function closeSeventhIssue(): void {
  if (source.value.some((issue) => issue.id === 'GV-1047')) return
  source.value = [
    ...source.value,
    {
      id: 'GV-1047',
      team: 'platform',
      closedWeek: '2027-W04',
      labels: ['bug'],
      title: 'Retry flaky export',
    },
  ]
}

// ---- Drill-down -------------------------------------------------------------

const chart = ref<LineChartExposed | null>(null)
const heading = ref<HTMLElement | null>(null)
const countId = useId()

interface Results {
  readonly activation: LineChartActivation<TeamSeries, Week>
  readonly request: number
  readonly status: 'loading' | 'loaded' | 'failed'
  readonly records: readonly Issue[]
}

const results = shallowRef<Results | undefined>()
const announcement = ref('')
let requestNumber = 0

const openedPoint = computed(() =>
  results.value
    ? {
        seriesKey: results.value.activation.seriesKey,
        pointKey: results.value.activation.pointKey,
      }
    : undefined,
)

const resultsTitle = computed(() =>
  results.value
    ? `${results.value.activation.series.label} · ${results.value.activation.point.label}`
    : '',
)

const countText = computed(() => {
  const current = results.value
  if (current?.status !== 'loaded') return ''
  const now = current.records.length
  const charted = current.activation.value
  const noun = now === 1 ? 'issue' : 'issues'
  return now === charted
    ? `${String(now)} ${noun}`
    : `${String(now)} now · ${String(charted)} when charted`
})

async function load(activation: LineChartActivation<TeamSeries, Week>) {
  const request = ++requestNumber
  results.value = { activation, request, status: 'loading', records: [] }
  announcement.value = ''
  try {
    const records = await fetchAll({
      team: activation.series.team,
      week: activation.pointKey,
      label: filter.value,
    })
    // A later activation or a filter change replaced this request.
    if (request !== requestNumber) return
    results.value = { activation, request, status: 'loaded', records }
    announcement.value = countText.value.replace('·', ',')
  } catch {
    if (request !== requestNumber) return
    results.value = { activation, request, status: 'failed', records: [] }
  }
}

async function onActivate(activation: LineChartActivation<TeamSeries, Week>) {
  void load(activation)
  // Focus moves once, now, never when the response arrives.
  await nextTick()
  heading.value?.focus()
}

function retry(): void {
  if (results.value) void load(results.value.activation)
}

function backToChart(): void {
  const current = results.value
  if (!current) return
  const { activation } = current
  if (!chart.value?.focusPoint(activation, { origin: activation.origin })) {
    chart.value?.focusPlot()
  }
}

function onQueryChange(): void {
  // Close the results and chart the new query; focus stays on the control.
  requestNumber++
  results.value = undefined
  announcement.value = ''
  reloadChart()
}

const helper = defineDataTableColumns<Issue>()
const columns = [
  helper.accessorKey('id', { header: 'Issue' }),
  helper.accessorKey('title', { header: 'Title' }),
  helper.accessorKey('closedWeek', { header: 'Closed' }),
]
const search = ref('')
</script>

<template>
  <div class="line-chart-demo closures-demo">
    <div class="closures-demo__header">
      <h2 class="closures-demo__title">Weekly issue closures by team</h2>
      <label class="closures-demo__filter">
        Issue type
        <select v-model="filter" @change="onQueryChange">
          <option
            v-for="(text, value) in filterLabels"
            :key="value"
            :value="value"
          >
            {{ text }}
          </option>
        </select>
      </label>
    </div>
    <div
      data-layout="grid"
      data-layout-gap="sm"
      class="closures-demo__tiles"
      data-testid="kpi-tiles"
    >
      <GhostCard
        v-for="tile in tiles"
        :key="tile.key"
        class="closures-demo__tile"
        :data-tile="tile.key"
      >
        <h3 class="closures-demo__tile-label">{{ tile.label }}</h3>
        <p class="closures-demo__tile-value">
          <span class="closures-demo__tile-number">{{ tile.value }}</span>
          <span v-if="tile.unit" class="closures-demo__tile-unit">{{
            ` ${tile.unit}`
          }}</span>
        </p>
        <p v-if="tile.delta" class="closures-demo__tile-delta">
          <GhostBadge :tone="tile.delta.tone">
            <span v-if="tile.delta.arrow" aria-hidden="true">{{
              tile.delta.arrow
            }}</span>
            {{ tile.delta.text }}
          </GhostBadge>
        </p>
      </GhostCard>
    </div>
    <GhostLineChart
      ref="chart"
      label="Weekly issue closures by team"
      :points="weeks"
      :series="series"
      :opened-point="openedPoint"
      x-label="Week"
      y-label="Issues closed"
      activatable
      @activate="onActivate"
    />

    <fieldset class="closures-demo__controls">
      <legend>Simulate</legend>
      <GhostButton type="button" @click="closeSeventhIssue">
        Close GV-1047 in Platform, week 4
      </GhostButton>
      <GhostButton type="button" @click="reloadChart">Reload chart</GhostButton>
      <label
        ><input v-model="slowResponses" type="checkbox" /> Slow responses</label
      >
      <label
        ><input v-model="failNextRequest" type="checkbox" /> Fail the next
        request</label
      >
      <label
        ><input
          v-model="emptyResponse"
          type="checkbox"
          @change="onQueryChange"
        />
        Chart an empty response</label
      >
    </fieldset>

    <section
      v-if="results"
      class="closures-demo__results"
      :aria-labelledby="`${countId}-heading`"
    >
      <h3
        :id="`${countId}-heading`"
        ref="heading"
        tabindex="-1"
        :aria-describedby="countText ? countId : undefined"
      >
        {{ resultsTitle }}
      </h3>
      <p :id="countId" class="closures-demo__count">
        {{ results.status === 'loading' ? 'Loading issues…' : countText }}
      </p>
      <p class="closures-demo__status" role="status">{{ announcement }}</p>
      <GhostButton type="button" @click="backToChart"
        >Back to chart</GhostButton
      >
      <GhostInlineAlert
        v-if="results.status === 'failed'"
        :heading-level="4"
        as="section"
      >
        <template #title>Issues could not be loaded</template>
        <template #message>The request failed. Try again.</template>
        <template #actions>
          <GhostButton type="button" @click="retry">Try again</GhostButton>
        </template>
      </GhostInlineAlert>
      <GhostDataTable
        v-if="results.status === 'loaded'"
        v-model:global-filter="search"
        :data="results.records"
        :columns="columns"
        :get-row-id="(row) => row.id"
        :aria-label="`Issues for ${resultsTitle}`"
      >
        <GhostDataTablePreset
          :columns="columns"
          :layout-slots="['footer']"
          search-label="Search issues"
          empty-title="No issues"
          :empty-heading-level="4"
        >
          <template #footer="{ rowCount }">
            {{ rowCount }} of {{ results.records.length }}
          </template>
        </GhostDataTablePreset>
      </GhostDataTable>
    </section>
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

<style>
/* Dashboard layout around the chart. */
.closures-demo {
  display: grid;
  gap: 0.75rem;
  /* Let the chart shrink to the container on narrow screens. */
  grid-template-columns: minmax(0, 1fr);
}
.closures-demo__header {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  justify-content: space-between;
}
.closures-demo__title {
  font-size: 1rem;
  margin: 0;
}
.closures-demo__filter {
  display: inline-flex;
  gap: 0.5rem;
}
/* Three tiles share a row from about 40rem; narrower, they stack. */
.closures-demo__tiles {
  --ghost-layout-min: 12rem;
}
.closures-demo__tile-label {
  font-size: 0.875rem;
  font-weight: 600;
  margin: 0;
}
.closures-demo__tile-value {
  margin: 0.25rem 0;
}
.closures-demo__tile-number {
  font-size: 1.75rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.2;
}
.closures-demo__tile-unit,
.closures-demo__tile-value:not(:has(.closures-demo__tile-unit)) {
  color: var(--ghost-text-muted, GrayText);
}
.closures-demo__tile-delta {
  margin: 0;
}
/* A long delta ("Not comparable: Week 3 is missing Platform") wraps inside a
 * narrow tile instead of overflowing it. */
.closures-demo__tile-delta .ghost-badge {
  white-space: normal;
}
.closures-demo__controls {
  border: 1px dashed var(--ghost-border-default, GrayText);
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
}
.closures-demo__results {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}
.closures-demo__results h3 {
  font-size: 1rem;
  margin: 0;
}
.closures-demo__count {
  margin: 0;
}
.closures-demo__status {
  block-size: 1px;
  clip-path: inset(50%);
  inline-size: 1px;
  margin: 0;
  overflow: hidden;
  position: absolute;
  white-space: nowrap;
}
</style>
