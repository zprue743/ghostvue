<script
  setup
  lang="ts"
  generic="
    TSeries extends LineChartSeries = LineChartSeries,
    TPoint extends LineChartPoint = LineChartPoint
  "
>
import {
  asMeasured,
  indexChart,
  observationAt,
  slotKey,
  type ChartSlot,
} from '@ghostvue/core/chart-parts'
import { computed, shallowRef, useTemplateRef, watch } from 'vue'

import { cellMessages, refKey } from './chart-model'
import { logGhostCode } from './dev-codes'
import { useConfigMessages } from './ghost-config-provider'
import type {
  GhostHeatmapEmits,
  GhostHeatmapExposed,
  GhostHeatmapProps,
  GhostHeatmapSlots,
} from './ghost-heatmap'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  LineChartDirection,
  LineChartPoint,
  LineChartSeries,
} from './ghost-line-chart'
import {
  MAX_CELLS,
  defaultHeatmapMessages,
  heatmapScale,
  isValidThresholds,
} from './heatmap-model'
import {
  useChartInteraction,
  useChartValues,
  warnAboutChartData,
} from './use-chart-interaction'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Headless GhostHeatmap (docs/components/heatmap-spec.md). A real table is the
 * grid: series are rows, points are columns, and every value is a cell with its
 * exact number in its name. Keys, presses and focus are the other charts'.
 *
 * Native attributes, `class` and `style` fall through to the root.
 */

const props = withDefaults(
  defineProps<
    GhostHeatmapProps<TSeries, TPoint> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    seriesLabel: undefined,
    showValues: true,
    valueDomain: undefined,
    thresholds: undefined,
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    activatable: false,
    openedPoint: undefined,
    messages: undefined,
  },
)

const emit = defineEmits<GhostHeatmapEmits<TSeries, TPoint>>()

defineSlots<GhostHeatmapSlots<TSeries, TPoint>>()

const summaryId = useGhostId('ghost-heatmap-summary')

const rootRef = useTemplateRef<HTMLElement>('root')
const bandRef = useTemplateRef<HTMLElement>('band')
const readoutRef = useTemplateRef<HTMLElement>('readout')
const scrollerRef = useTemplateRef<HTMLElement>('scroller')
const gridRef = useTemplateRef<HTMLTableElement>('grid')
const emptyRef = useTemplateRef<HTMLElement>('empty')

const configMessages = useConfigMessages('heatmap', () => props.messages)
const text = computed(() => ({
  ...cellMessages,
  ...defaultHeatmapMessages,
  ...configMessages.value,
}))

// ---- Data ------------------------------------------------------------------------------

const index = computed(() => indexChart(props.series, props.points))
const scale = computed(() =>
  heatmapScale(index.value.values, props.valueDomain, props.thresholds),
)

const { formatMeasured, formatNumber, isActivatable } = useChartValues(props)

const optionalNumber = (value: number | undefined) =>
  value === undefined ? undefined : formatNumber(value)

const legend = computed(() =>
  scale.value.levels.map((level) => ({
    level,
    text: text.value.level(
      level,
      optionalNumber(level.from),
      optionalNumber(level.to),
    ),
  })),
)

/* The rows with the text of every cell. Apart from focus and inspection, so a
 * key press does not call the application again. */
const rows = computed(() =>
  index.value.series.map((series, seriesIndex) => ({
    series,
    cells: index.value.points.map((point, pointIndex) => {
      const observation = observationAt(index.value, seriesIndex, pointIndex)
      const measured = asMeasured(observation)
      const valueText = measured ? formatMeasured(measured) : text.value.noData
      return {
        key: slotKey(series.key, point.key),
        point,
        observation,
        text: valueText,
        name: text.value.cellName(observation, valueText),
        level: measured && scale.value.levelOf(measured.value),
        activatable: measured && isActivatable(measured),
        shown: props.showValues ? (measured ? valueText : '—') : undefined,
      }
    }),
  })),
)

const cellAt = ({ seriesIndex, pointIndex }: ChartSlot) =>
  rows.value[seriesIndex]?.cells[pointIndex]

const summaryText = computed(() => {
  const summary = text.value.summary({
    series: index.value.series,
    points: index.value.points,
    lowest: optionalNumber(scale.value.lowest),
    highest: optionalNumber(scale.value.highest),
  })
  return rows.value
    .flatMap(({ cells }) => cells)
    .some(({ activatable }) => activatable)
    ? `${summary} ${text.value.activateHint}`
    : summary
})

const openedKey = computed(() => refKey(props.openedPoint))

// ---- Interaction -----------------------------------------------------------------------

/*
 * The browser lays out the table, so only the arrow keys and scrolling need the
 * direction. It is read right before, because a table that keeps its size does
 * not report that the page changed it.
 */
const direction = shallowRef<LineChartDirection>('ltr')
function readDirection(): void {
  if (rootRef.value)
    direction.value = getComputedStyle(rootRef.value)
      .direction as LineChartDirection
}

/**
 * The rendered place of the cell at a position in the table. `'kept'` between
 * two cells and on a column header, and `undefined` on a row header.
 */
function placeAt(x: number, y: number): ChartSlot | 'kept' | undefined {
  const table = gridRef.value
  // jsdom has no layout and no elementFromPoint.
  if (!table || !('elementFromPoint' in document)) return undefined
  const box = table.getBoundingClientRect()
  // A fixed header can cover a cell, so the boxes of the cells do not tell.
  const cell = document
    .elementFromPoint(box.left + x, box.top + y)
    ?.closest<HTMLTableCellElement>('td, th')
  const row = cell?.closest('tr')
  if (!cell || !row?.rowIndex) return 'kept'
  return cell.cellIndex > 0
    ? { seriesIndex: row.rowIndex - 1, pointIndex: cell.cellIndex - 1 }
    : undefined
}

const {
  tabStopKey,
  focusVisibleKey,
  cellRef,
  statusMessage,
  pointerSlot,
  pressActivates,
  inspected,
  inspectedKey,
  readoutVisible,
  gridListeners,
  onAreaPointerleave,
  focusPoint,
  focusPlot,
} = useChartInteraction<TSeries, TPoint>({
  index,
  dir: direction,
  elements: {
    plot: gridRef,
    grid: gridRef,
    readout: readoutRef,
    empty: emptyRef,
  },
  inspectAt: (x, y): ChartSlot | undefined => {
    const place = placeAt(x, y)
    // On the way to the readout over the column headers, the last cell stays.
    const slot = place === 'kept' ? pointerSlot.value : place
    return slot && cellAt(slot) && slot
  },
  resolvePress: (x, y, focused) => {
    const place = placeAt(x, y)
    return typeof place === 'object'
      ? {
          ...place,
          inside: true,
          onFocused: !!focused && cellAt(focused) === cellAt(place),
        }
      : undefined
  },
  isActivatable,
  messages: () => text.value,
  onActivate: (activation) => {
    emit('activate', activation)
  },
  keepsInspection: (target) =>
    [scrollerRef, bandRef].some(({ value }) => value?.contains(target)),
})

/*
 * Scrolls a focused cell into view, clear of headers that a stylesheet keeps in
 * place. The boxes tell whether it does: a header that scrolls away never covers
 * a cell.
 */
function revealCell({ target }: FocusEvent): void {
  // Nothing else in the table takes focus.
  const cell = target as HTMLTableCellElement
  const rowHeader = cell.parentElement?.firstElementChild
  const columnHeader = gridRef.value?.rows[0]?.cells[cell.cellIndex]
  // jsdom has neither method.
  if (!rowHeader || !columnHeader || !('scrollBy' in cell)) return
  readDirection()
  cell.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
    behavior: 'instant',
  })
  const box = cell.getBoundingClientRect()
  const side = rowHeader.getBoundingClientRect()
  scrollerRef.value?.scrollBy({
    left:
      direction.value === 'rtl'
        ? Math.max(0, box.right - side.left)
        : Math.min(0, box.left - side.right),
    top: Math.min(0, box.top - columnHeader.getBoundingClientRect().bottom),
    behavior: 'instant',
  })
}

/*
 * The keys that mark a cell of a row, for `v-memo`: focus and inspection change
 * two cells, so only their rows render again.
 */
const marksIn = ({ cells }: (typeof rows.value)[number]) =>
  [
    tabStopKey.value,
    inspectedKey.value,
    focusVisibleKey.value,
    openedKey.value,
  ].map((marked) => cells.some(({ key }) => key === marked) && marked)

// ---- Readout ---------------------------------------------------------------------------

const inspectedCell = computed(() => inspected.value && cellAt(inspected.value))

/** A press target of at least 24 pixels, which no stylesheet can shrink. */
const CELL_STYLE = { minWidth: '24px', height: '24px' }

// ---- Development warnings --------------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  warnAboutChartData({
    input: () => [props.series, props.points],
    codes: {
      duplicateKey: 'GHOST250',
      duplicateValue: 'GHOST251',
      droppedValue: 'GHOST252',
      invalidDomain: 'GHOST253',
    },
    index,
    domain: () => props.valueDomain,
  })
  watch(
    () => props.thresholds,
    (thresholds) => {
      if (thresholds && !isValidThresholds(thresholds))
        logGhostCode('GHOST254', { thresholds: `[${thresholds.join(', ')}]` })
    },
    { immediate: true },
  )
  watch(
    () => index.value.series.length * index.value.points.length,
    (count) => {
      if (count > MAX_CELLS)
        logGhostCode('GHOST255', {
          count: String(count),
          limit: String(MAX_CELLS),
        })
    },
    { immediate: true },
  )
}

// ---- Exposed ---------------------------------------------------------------------------

defineExpose<GhostHeatmapExposed>({
  focusPoint,
  focusPlot,
})
</script>

<template>
  <div
    ref="root"
    class="ghost-heatmap"
    data-part="root"
    data-ghost-heatmap
    :dir="props.dir"
    :data-values="showValues ? 'shown' : 'hidden'"
    :data-level-count="legend.length"
  >
    <template v-if="index.series.length && index.points.length">
      <div :id="summaryId" data-part="summary" :style="visuallyHiddenStyle">
        {{ summaryText }}
      </div>
      <ul
        v-if="legend.length"
        data-part="legend"
        :aria-label="text.legendLabel"
      >
        <li
          v-for="entry in legend"
          :key="entry.level.index"
          data-part="legend-item"
          :data-level="entry.level.index"
        >
          <span data-part="legend-sample" aria-hidden="true" />
          <span dir="auto">{{ entry.text }}</span>
        </li>
      </ul>
      <div
        v-if="!showValues"
        ref="band"
        data-part="readout-band"
        @pointerleave="onAreaPointerleave"
      >
        <div
          v-if="inspectedCell && readoutVisible"
          ref="readout"
          data-part="readout"
          aria-hidden="true"
        >
          <slot
            name="readout"
            v-bind="inspectedCell.observation"
            :text="inspectedCell.text"
            :level="inspectedCell.level"
          >
            {{ inspectedCell.name }}
          </slot>
        </div>
      </div>
      <div
        ref="scroller"
        role="region"
        data-part="scroller"
        :aria-label="label"
        style="overflow-x: auto"
        @keydown.capture="readDirection"
        @focusin="revealCell"
        @pointerleave="onAreaPointerleave"
      >
        <table
          ref="grid"
          role="grid"
          data-part="grid"
          :aria-label="label"
          aria-readonly="true"
          :aria-describedby="summaryId"
          :data-press-activates="pressActivates ? '' : undefined"
          v-on="gridListeners"
        >
          <thead>
            <tr>
              <th v-if="seriesLabel" scope="col" data-part="column-header">
                {{ seriesLabel }}
              </th>
              <td v-else data-part="column-header" />
              <th
                v-for="point in index.points"
                :key="point.key"
                scope="col"
                data-part="column-header"
              >
                {{ point.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.series.key"
              v-memo="[row, ...marksIn(row)]"
              data-part="row"
            >
              <th scope="row" data-part="row-header">{{ row.series.label }}</th>
              <td
                v-for="cell in row.cells"
                :key="cell.key"
                :ref="cellRef(row.series.key, cell.point.key)"
                role="gridcell"
                data-part="cell"
                :aria-label="cell.name"
                :aria-current="openedKey === cell.key ? 'true' : undefined"
                :tabindex="tabStopKey === cell.key ? 0 : -1"
                :data-level="cell.level?.index"
                :data-missing="cell.level ? undefined : ''"
                :data-activatable="cell.activatable ? '' : undefined"
                :data-opened="openedKey === cell.key ? '' : undefined"
                :data-inspected="inspectedKey === cell.key ? '' : undefined"
                :data-focus-visible="
                  focusVisibleKey === cell.key ? '' : undefined
                "
                :style="CELL_STYLE"
              >
                <span v-if="cell.shown !== undefined" data-part="value">{{
                  cell.shown
                }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
    <div v-else ref="empty" data-part="empty" tabindex="-1">
      <slot name="empty">{{ text.empty }}</slot>
    </div>
    <span data-part="status" role="status" :style="visuallyHiddenStyle">
      {{ statusMessage }}
    </span>
  </div>
</template>
