<script lang="ts">
/*
 * Page arithmetic of the print preview recipe
 * (docs/components/gantt-spec.md#gantt-print-preview). Plain functions with no
 * Vue API, exported so tests/integration/gantt-print-preview-example.test.ts
 * can check them directly; the component below uses the same ones.
 */
// Shared with <script setup> below, which creates and compares the dates.
import { CalendarDate } from '@ghostvue/themes'

/** Landscape page content box in CSS pixels (96 per inch), after 0.5in margins. */
export const PAPERS = {
  letter: {
    label: 'Letter',
    width: 960,
    height: 720,
    size: 'letter landscape',
  },
  a4: { label: 'A4', width: 1026, height: 697, size: 'A4 landscape' },
} as const

export type Paper = keyof typeof PAPERS

/** The smallest printed day column. Two 31-day months still fit on Letter. */
export const MIN_DAY_WIDTH = 6

/** One printed sheet: a run of whole months (or whole weeks of one month). */
export interface PrintSheet {
  readonly start: CalendarDate
  readonly finish: CalendarDate
  readonly days: number
}

/** Row window of one printed page; `null` prints every row. */
export interface PageWindow {
  readonly start: number
  readonly rows: number
}

/** Days from `start` to `finish`, both included. */
function daysBetween(start: CalendarDate, finish: CalendarDate): number {
  return finish.compare(start) + 1
}

/**
 * Splits `start`–`finish` into sheets of at most ⌊timelineWidth / minDay⌋
 * days. Whole months are added to a sheet while it fits (the first and last
 * month count only their days in range). A month longer than a sheet on its
 * own is split into runs of whole weeks, and its last run closes its sheet.
 */
export function planSheets(
  start: CalendarDate,
  finish: CalendarDate,
  timelineWidth: number,
  minDayWidth = MIN_DAY_WIDTH,
): PrintSheet[] {
  if (finish.compare(start) < 0) return []
  const capacity = Math.max(1, Math.floor(timelineWidth / minDayWidth))
  const weekRun = Math.max(1, Math.floor(capacity / 7)) * 7
  const sheets: PrintSheet[] = []
  let open: PrintSheet | undefined
  const close = () => {
    if (open) sheets.push(open)
    open = undefined
  }

  let monthStart = start
  while (monthStart.compare(finish) <= 0) {
    const monthEnd = monthStart
      .set({ day: 1 })
      .add({ months: 1 })
      .subtract({ days: 1 })
    const monthFinish = monthEnd.compare(finish) < 0 ? monthEnd : finish
    const days = daysBetween(monthStart, monthFinish)

    if (days > capacity) {
      close()
      for (let runStart = monthStart; runStart.compare(monthFinish) <= 0;) {
        const runEnd = runStart.add({ days: weekRun - 1 })
        const runFinish = runEnd.compare(monthFinish) < 0 ? runEnd : monthFinish
        sheets.push({
          start: runStart,
          finish: runFinish,
          days: daysBetween(runStart, runFinish),
        })
        runStart = runFinish.add({ days: 1 })
      }
    } else if (open && open.days + days <= capacity) {
      open = { start: open.start, finish: monthFinish, days: open.days + days }
    } else {
      close()
      open = { start: monthStart, finish: monthFinish, days }
    }
    monthStart = monthFinish.add({ days: 1 })
  }
  close()
  return sheets
}

/**
 * One day width for every sheet, so bars compare across sheets: the timeline
 * width over the longest sheet, rounded down to 0.01px and capped.
 */
export function sheetDayWidth(
  sheets: readonly PrintSheet[],
  timelineWidth: number,
  maxDayWidth: number,
): number {
  const longest = Math.max(1, ...sheets.map((sheet) => sheet.days))
  return Math.min(
    maxDayWidth,
    Math.floor((timelineWidth / longest) * 100) / 100,
  )
}

/** Rows that fit under the caption and header; the 2 is the treegrid's borders. */
export function rowsPerPage(
  pageHeight: number,
  caption: number,
  header: number,
  row: number,
): number {
  return Math.max(1, Math.floor((pageHeight - caption - header - 2) / row))
}

/** Row windows of one sheet's pages. An empty chart prints one page, no window. */
export function pageWindows(
  displayRows: number,
  perPage: number,
): (PageWindow | null)[] {
  if (displayRows === 0) return [null]
  const pages = Math.max(1, Math.ceil(displayRows / perPage))
  return Array.from({ length: pages }, (_, page) => ({
    start: page * perPage,
    rows: Math.min(perPage, displayRows - page * perPage),
  }))
}
</script>

<script setup lang="ts">
/*
 * A printable timeline: one GhostGantt per printed page, each showing a
 * window of rows under its own header, so every page repeats the task names
 * and date headings. The recipe's print block (`recipes/gantt.css`) does the
 * windowing; this component only decides the sheets, the day width and the
 * windows, from the same props as the chart on screen.
 */
import '@ghostvue/themes/recipes/gantt.css'
import {
  computed,
  nextTick,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue'

import {
  GhostButton,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostRadioGroup,
  GhostRadioGroupItem,
  type GhostDatePickerValue,
} from '@ghostvue/themes'
import {
  GhostGantt,
  type GanttDependency,
  type GanttEditRequest,
  type GanttTask,
} from '@ghostvue/vue'

const title = 'Release plan'
const locale = 'en-US'
const today = new CalendarDate(2027, 5, 12)
// The week on screen; the preview starts from it.
const range = {
  start: new CalendarDate(2027, 3, 8),
  finish: new CalendarDate(2027, 3, 14),
}

const date = (month: number, day: number) => new CalendarDate(2027, month, day)
const span = (
  id: string,
  title: string,
  start: CalendarDate,
  finish: CalendarDate,
  parentId?: string,
): GanttTask => ({
  id,
  title,
  ...(parentId === undefined ? {} : { parentId }),
  schedule: { kind: 'span', start, finish },
  editable: true,
})

const languages = [
  'French',
  'German',
  'Japanese',
  'Spanish',
  'Italian',
  'Korean',
  'Portuguese',
  'Dutch',
  'Polish',
  'Turkish',
]

// The app's filtered list: 40 tasks, 30 display rows while Localization is
// collapsed.
const tasks = shallowRef<readonly GanttTask[]>([
  span('kickoff', 'Kickoff', date(3, 8), date(3, 10)),
  span('research', 'Research', date(3, 9), date(4, 16)),
  span('design', 'Design', date(4, 5), date(4, 23)),
  span('brand', 'Brand refresh', date(4, 12), date(4, 30)),
  span('audit', 'Content audit', date(4, 6), date(4, 15)),
  span('pricing-model', 'Pricing model', date(4, 19), date(5, 7)),
  span('legal', 'Legal sign-off', date(5, 3), date(5, 7)),
  span('vendors', 'Vendor contracts', date(4, 26), date(5, 14)),
  span('migration', 'Data migration plan', date(4, 20), date(5, 5)),
  span('security', 'Security review', date(5, 10), date(5, 21)),
  span('a11y', 'Accessibility audit', date(5, 3), date(5, 14)),
  span('delivery', 'Delivery', date(5, 3), date(6, 18)),
  span('build', 'Build', date(5, 24), date(6, 11), 'delivery'),
  span('prototype', 'Prototype', date(5, 3), date(5, 14), 'delivery'),
  span('usability', 'Usability tests', date(5, 10), date(5, 13), 'delivery'),
  span('pilot', 'Pilot', date(5, 17), date(5, 21), 'delivery'),
  span('analytics', 'Analytics setup', date(5, 10), date(5, 19), 'delivery'),
  span('training', 'Support training', date(5, 17), date(5, 28), 'delivery'),
  span('site', 'Marketing site', date(5, 24), date(6, 4), 'delivery'),
  span('beta', 'Beta invite list', date(5, 12), date(5, 18), 'delivery'),
  span('pricing-page', 'Pricing page', date(6, 1), date(6, 9), 'delivery'),
  span('partners', 'Partner briefings', date(6, 7), date(6, 11), 'delivery'),
  span('notes', 'Release notes', date(6, 8), date(6, 17), 'delivery'),
  span('load', 'Load testing', date(6, 1), date(6, 8), 'delivery'),
  span('review', 'Review', date(6, 14), date(6, 18), 'delivery'),
  {
    id: 'launch',
    title: 'Launch',
    schedule: { kind: 'milestone', date: date(6, 21) },
    editable: true,
  },
  span('localization', 'Localization', date(6, 1), date(6, 25)),
  ...languages.map((language, index) =>
    span(
      `l10n-${language.toLowerCase()}`,
      `${language} strings`,
      date(6, 1 + index),
      date(6, 12 + index),
      'localization',
    ),
  ),
  span('retro', 'Retrospective', date(6, 28), date(6, 30)),
  span('handover', 'Handover', date(6, 22), date(6, 25)),
  span('archive', 'Archive', date(7, 1), date(7, 2)),
])

const link = (from: string, to: string): GanttDependency => ({
  id: `${from}-${to}`,
  type: 'finish-to-start',
  predecessorId: from,
  successorId: to,
})

const dependencies: readonly GanttDependency[] = [
  // Design starts before Research finishes: drawn as supplied.
  link('research', 'design'),
  link('design', 'build'),
  link('prototype', 'pilot'),
  link('build', 'review'),
  link('review', 'launch'),
]

// Controlled, so the preview prints the same collapsed groups.
const expanded = ref<readonly string[]>(['delivery'])

function onEditRequest(request: GanttEditRequest) {
  tasks.value = tasks.value.map((task) =>
    task.id === request.taskId ? { ...task, schedule: request.proposed } : task,
  )
}

// ---- Preview -----------------------------------------------------------------

const host = useTemplateRef<HTMLElement>('host')
const opener = useTemplateRef<InstanceType<typeof GhostButton>>('opener')
const heading = useTemplateRef<HTMLElement>('heading')
const previewOpen = ref(false)
const startDate = shallowRef<GhostDatePickerValue>(range.start)
const finishDate = shallowRef<GhostDatePickerValue>(range.finish)
const paper = ref<Paper>('letter')

/*
 * Paper shows the schedule, not the current edit: read-only copies offer no
 * gestures or Edit dates buttons, and no selection or errors are passed.
 */
const printTasks = computed(() =>
  tasks.value.map((task) => ({ ...task, editable: false })),
)

// Measured from the first sheet's chart on screen; print does not change them.
const remPx = ref(16)
const headerHeight = ref(0)
const displayRows = ref(0)
// Measured from the first printed page, which carries the printed row height.
const printedRowHeight = ref(0)
const hostAttributes = ref<Record<string, string>>({})
const hostClass = ref<string>()

const previewRange = computed(() => {
  const start = startDate.value
  const finish = finishDate.value
  return start instanceof CalendarDate &&
    finish instanceof CalendarDate &&
    finish.compare(start) >= 0
    ? { start, finish }
    : undefined
})

const page = computed(() => PAPERS[paper.value])
/*
 * The printed Task column, set on each printed chart so a wider column the app
 * picks for the screen never cuts the timeline off the paper.
 */
const taskWidth = '10rem'
// The Task, Dates and Dependencies columns (37rem) and two hairline borders.
const timelineWidth = computed(() => page.value.width - 37 * remPx.value - 2)

const sheets = computed(() => {
  const value = previewRange.value
  return value ? planSheets(value.start, value.finish, timelineWidth.value) : []
})

const dayWidth = computed(() =>
  sheetDayWidth(sheets.value, timelineWidth.value, 2.5 * remPx.value),
)

/*
 * The printed row height: 3.25rem on paper whatever the density, or the
 * app's own --ghost-gantt-row-height where a rule sets it on the chart, so
 * the windows and the printed rows use the same value.
 */
const rowHeight = computed(() => printedRowHeight.value || 3.25 * remPx.value)

const windows = computed(() =>
  pageWindows(
    displayRows.value,
    rowsPerPage(
      page.value.height,
      2 * remPx.value,
      headerHeight.value,
      rowHeight.value,
    ),
  ),
)

const dateText = new Intl.DateTimeFormat(locale, {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const rangeText = (sheet: PrintSheet) =>
  `${dateText.format(sheet.start.toDate('UTC'))} to ${dateText.format(sheet.finish.toDate('UTC'))}`

const pages = computed(() =>
  sheets.value.flatMap((sheet, sheetIndex) =>
    windows.value.map((window, pageIndex) => {
      const position = `sheet ${String(sheetIndex + 1)} of ${String(sheets.value.length)}, page ${String(pageIndex + 1)} of ${String(windows.value.length)}`
      return {
        key: `${sheet.start.toString()}-${String(pageIndex)}`,
        sheet,
        label: `${title}, ${position}`,
        caption: `${title} · ${rangeText(sheet)} · ${position}`,
        style: {
          blockSize: `${String(page.value.height)}px`,
          '--ghost-gantt-day-width': `${String(dayWidth.value)}px`,
          '--ghost-gantt-row-height': '3.25rem',
          ...(window
            ? {
                '--ghost-gantt-window-start': String(window.start),
                '--ghost-gantt-window-rows': String(window.rows),
              }
            : {}),
        },
      }
    }),
  ),
)

function measure() {
  const root = host.value
  if (!root) return
  remPx.value =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const chart = root.querySelector(
    '.gantt-print-preview__sheet [data-ghost-gantt]',
  )
  if (!chart) return
  headerHeight.value =
    chart.querySelector('[data-part="header"]')?.getBoundingClientRect()
      .height ?? 0
  // Every display row is mounted; the empty-state row does not count.
  displayRows.value = [...chart.querySelectorAll('[data-part="row"]')].filter(
    (row) => !row.querySelector('[data-part="empty"]'),
  ).length
  /*
   * The print container is not rendered on screen, so this reads the row's
   * computed block size (an absolute length), not its box.
   */
  const printedRow = document.querySelector(
    '.gantt-print-pages [data-ghost-gantt] [data-part="row"]',
  )
  printedRowHeight.value = printedRow
    ? Number.parseFloat(getComputedStyle(printedRow).blockSize) || 0
    : 0
}

watch([previewOpen, sheets, expanded, tasks], measure, { flush: 'post' })

/*
 * The printed pages are teleported to <body>, so their container repeats the
 * chart's nearest theme host: its `ghost-theme` class (the default theme) or
 * its `data-ghost-theme`, then the density and mode where they are set.
 */
function readHostAttributes() {
  const attributes: Record<string, string> = {}
  const themeHost = host.value?.closest('.ghost-theme, [data-ghost-theme]')
  const theme = themeHost?.getAttribute('data-ghost-theme')
  if (theme) attributes['data-ghost-theme'] = theme
  for (const name of ['data-ghost-density', 'data-ghost-mode']) {
    const value = host.value?.closest(`[${name}]`)?.getAttribute(name)
    if (value) attributes[name] = value
  }
  hostAttributes.value = attributes
  hostClass.value = themeHost?.classList.contains('ghost-theme')
    ? 'ghost-theme'
    : undefined
}

async function openPreview() {
  readHostAttributes()
  previewOpen.value = true
  await nextTick()
  heading.value?.focus()
}

async function closePreview() {
  previewOpen.value = false
  await nextTick()
  const button: unknown = opener.value?.$el
  if (button instanceof HTMLElement) button.focus()
}

function selectPaper(value: string) {
  if (value === 'letter' || value === 'a4') paper.value = value
}

async function print() {
  if (sheets.value.length === 0) return
  measure()
  await nextTick()
  window.print()
}

/*
 * Mounted only while the preview is open: the paper size (custom properties
 * do not work in @page), and in print everything on <body> except the pages,
 * so closing the preview prints the live chart again. Page margins come from
 * @page alone: a body margin would push the first page-sized wrapper onto a
 * second sheet and leave the first one blank.
 */
watchEffect((onCleanup) => {
  if (!previewOpen.value) return
  const style = document.createElement('style')
  const hideDays =
    dayWidth.value < remPx.value
      ? '.gantt-print-preview [data-gantt-day], .gantt-print-pages [data-gantt-day] { display: none; }'
      : ''
  style.textContent = `@page { size: ${page.value.size}; margin: 0.5in; }
@media print {
  html, body { margin: 0; padding: 0; }
  body > :not(.gantt-print-pages) { display: none; }
}
${hideDays}`
  document.head.append(style)
  onCleanup(() => {
    style.remove()
  })
})
</script>

<template>
  <div ref="host" class="ghost-themed-scope">
    <div class="gantt-print-demo">
      <div class="gantt-print-demo__toolbar">
        <GhostButton
          ref="opener"
          variant="outline"
          :aria-expanded="previewOpen"
          @click="previewOpen ? closePreview() : openPreview()"
        >
          Print preview
        </GhostButton>
      </div>
      <GhostGantt
        v-model:expanded="expanded"
        class="gantt-print-demo__chart"
        :aria-label="title"
        :locale="locale"
        :tasks="tasks"
        :dependencies="dependencies"
        :range="range"
        :today="today"
        :portal-to="host ?? 'body'"
        @edit-request="onEditRequest"
      >
        <template #bar="{ task }">{{ task.title }}</template>
        <template #empty>No tasks match this filter.</template>
      </GhostGantt>

      <section
        v-if="previewOpen"
        class="gantt-print-preview"
        aria-labelledby="gantt-print-preview-heading"
      >
        <h2
          id="gantt-print-preview-heading"
          ref="heading"
          class="gantt-print-preview__heading"
          tabindex="-1"
        >
          Print preview
        </h2>
        <div class="gantt-print-preview__controls">
          <GhostDatePicker v-model="startDate" :today="today">
            <div class="gantt-print-preview__date">
              <GhostField>
                <GhostFieldLabel>Start</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostDatePickerInput v-bind="field" />
                </GhostFieldControl>
              </GhostField>
              <GhostDatePickerTrigger aria-label="Choose start date" />
            </div>
            <GhostDatePickerContent />
          </GhostDatePicker>
          <GhostDatePicker v-model="finishDate" :today="today">
            <div class="gantt-print-preview__date">
              <GhostField>
                <GhostFieldLabel>Finish</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostDatePickerInput v-bind="field" />
                </GhostFieldControl>
              </GhostField>
              <GhostDatePickerTrigger aria-label="Choose finish date" />
            </div>
            <GhostDatePickerContent />
          </GhostDatePicker>
          <GhostRadioGroup
            :model-value="paper"
            as="fieldset"
            name="gantt-print-paper"
            class="gantt-print-preview__paper"
            @update:model-value="selectPaper"
          >
            <legend>Paper</legend>
            <label v-for="(option, key) in PAPERS" :key="key">
              <GhostRadioGroupItem :value="key" /> {{ option.label }}
            </label>
          </GhostRadioGroup>
          <div class="gantt-print-preview__actions">
            <GhostButton
              :aria-disabled="sheets.length === 0 ? 'true' : undefined"
              @click="print"
            >
              Print
            </GhostButton>
            <GhostButton variant="outline" tone="neutral" @click="closePreview">
              Close
            </GhostButton>
          </div>
        </div>
        <p class="gantt-print-preview__note">
          In the print dialog, choose landscape and {{ page.label }} paper.
        </p>
        <p v-if="sheets.length === 0" role="alert">
          Choose a start date on or before the finish date.
        </p>
        <div
          v-else
          class="gantt-print-preview__sheets"
          role="region"
          aria-label="Printed sheets"
          tabindex="0"
        >
          <div
            v-for="(sheet, index) in sheets"
            :key="sheet.start.toString()"
            class="gantt-print-preview__sheet"
          >
            <p class="gantt-print-preview__caption">
              Sheet {{ index + 1 }} of {{ sheets.length }}:
              {{ rangeText(sheet) }}, {{ windows.length }}
              {{ windows.length === 1 ? 'page' : 'pages' }}
            </p>
            <GhostGantt
              :aria-label="`${title}, sheet ${index + 1} of ${sheets.length}`"
              :style="{
                '--ghost-gantt-day-width': `${dayWidth}px`,
                '--ghost-gantt-task-width': taskWidth,
              }"
              :locale="locale"
              :tasks="printTasks"
              :dependencies="dependencies"
              :expanded="expanded"
              :range="sheet"
              :today="today"
            >
              <template #bar="{ task }">{{ task.title }}</template>
              <template #empty>No tasks match this filter.</template>
            </GhostGantt>
          </div>
        </div>

        <!--
          Shown only in print. A direct child of <body>, never inside a dialog
          or drawer (the theme print defaults hide those). `ghost-themed-scope`
          keeps the recipe in scope there; the repeated theme host supplies
          the tokens.
        -->
        <Teleport to="body">
          <div
            class="gantt-print-pages ghost-themed-scope"
            :class="hostClass"
            v-bind="hostAttributes"
          >
            <section
              v-for="printed in pages"
              :key="printed.key"
              class="gantt-print-page"
              :style="printed.style"
            >
              <p class="gantt-print-page__caption">{{ printed.caption }}</p>
              <GhostGantt
                :aria-label="printed.label"
                :style="{ '--ghost-gantt-task-width': taskWidth }"
                :locale="locale"
                :tasks="printTasks"
                :dependencies="dependencies"
                :expanded="expanded"
                :range="printed.sheet"
                :today="today"
              >
                <template #bar="{ task }">{{ task.title }}</template>
                <template #empty>No tasks match this filter.</template>
              </GhostGantt>
            </section>
          </div>
        </Teleport>
      </section>
    </div>
  </div>
</template>

<style>
/* Unscoped: these rules reach the chart parts and the teleported pages. */
.gantt-print-demo {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
}

.gantt-print-demo__toolbar {
  display: flex;
  justify-content: flex-end;
}

/*
 * Twelve rows scroll on screen (the recipe's header and default row height).
 * The cap is scoped to screen: in print the treegrid no longer scrolls, so a
 * cap there would cut every row past it.
 */
@media screen {
  .gantt-print-demo__chart > [data-part='treegrid'] {
    max-block-size: calc(
      2.25rem + 2 * var(--ghost-space-inset-xs) + 12 *
        (
          var(--ghost-control-size-sm-min) + 2.25rem + 2 *
            var(--ghost-space-gap-xs) + 2 * var(--ghost-space-inset-xs)
        ) +
        2px
    );
  }
}

.gantt-print-preview {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.75rem);
}

.gantt-print-preview__heading {
  font-size: var(--ghost-type-size-md, 1rem);
  margin: 0;
}

.gantt-print-preview__controls {
  align-items: end;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md, 1rem);
}

.gantt-print-preview__date {
  align-items: end;
  display: flex;
  gap: var(--ghost-space-gap-xs, 0.5rem);
}

.gantt-print-preview__paper {
  border: 0;
  display: flex;
  gap: var(--ghost-space-gap-sm, 0.75rem);
  margin: 0;
  padding: 0;
}

.gantt-print-preview__paper > legend {
  font-size: var(--ghost-type-size-sm, 0.875rem);
  font-weight: var(--ghost-type-weight-medium, 500);
  margin-block-end: var(--ghost-space-gap-xs, 0.5rem);
  padding: 0;
}

.gantt-print-preview__actions {
  display: flex;
  gap: var(--ghost-space-gap-xs, 0.5rem);
}

.gantt-print-preview__note,
.gantt-print-preview__caption {
  color: var(--ghost-text-muted, GrayText);
  font-size: var(--ghost-type-size-sm, 0.875rem);
  margin: 0;
}

.gantt-print-preview__sheets {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  overflow-x: auto;
}

/* Never the recipe's narrow layout, which drops the Dates and Dependencies. */
.gantt-print-preview__sheet,
.gantt-print-page {
  min-inline-size: 40rem;
}

.gantt-print-pages {
  display: none;
}

@media print {
  .gantt-print-pages {
    display: block;
  }
}

/* Its block size is the page's; overflow is cut instead of adding a sheet. */
.gantt-print-page {
  box-sizing: border-box;
  break-inside: avoid;
  overflow: clip;
}

.gantt-print-page + .gantt-print-page {
  break-before: page;
}

.gantt-print-page__caption {
  block-size: 2rem;
  font-size: var(--ghost-type-size-sm, 0.875rem);
  line-height: 2rem;
  margin: 0;
  overflow: hidden;
  white-space: nowrap;
}
</style>
