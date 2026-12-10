<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useId } from 'vue'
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

function reloadChart(): void {
  series.value = chartSeries(source.value, filter.value)
}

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

function onFilterChange(): void {
  // Close the results and chart the new filter; focus stays on the filter.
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
        <select v-model="filter" @change="onFilterChange">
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
 * other charts. Every headless line chart example carries this same block, so
 * copy it once per app. Colors read GhostVue semantic tokens when a theme is
 * loaded and fall back to CSS system colors.
 */

.line-chart-demo {
  --line-chart-demo-series-0: var(--ghost-accent-solid-bg, LinkText);
  --line-chart-demo-series-1: var(--ghost-warning-fg, #a15c00);
  --line-chart-demo-series-2: var(--ghost-success-fg, #1f7a3a);
  --line-chart-demo-series-3: var(--ghost-danger-fg, #b3261e);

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
  fill: var(--ghost-surface-muted-fg, GrayText);
  font-size: 0.75rem;
}

.line-chart-demo [data-part='direct-label'] {
  font-size: 0.75rem;
  font-weight: 600;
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
  box-shadow: 0 0 0 2px var(--ghost-focus-ring, Highlight);
}
.line-chart-demo [data-part='cell'][data-missing][data-focus-visible] {
  background: color-mix(
    in srgb,
    var(--ghost-focus-ring, Highlight) 12%,
    transparent
  );
}
.line-chart-demo [data-part='cell'][data-opened] {
  box-shadow: 0 0 0 2px currentColor;
}

.line-chart-demo [data-part='grid'][data-press-activates] {
  cursor: pointer;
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
.line-chart-demo [data-part='table'] :is(th, td) {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
  padding: 0.25rem 0.75rem;
  text-align: start;
}

.line-chart-demo [data-part='empty'] {
  padding: 2rem;
  text-align: center;
}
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
