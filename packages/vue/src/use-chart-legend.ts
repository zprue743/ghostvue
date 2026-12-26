import { at, type ChartIndex } from '@ghostvue/core/chart-parts'
import { computed, shallowRef, type ComputedRef } from 'vue'

import type {
  LineChartDirection,
  LineChartPoint,
  LineChartSeries,
  LineChartSeriesKey,
} from './ghost-line-chart'
import { matchesFocusVisible } from './use-chart-interaction'
import { useControllableState } from './use-controllable-state'

/*
 * Hidden series and the interactive legend of GhostLineChart and
 * GhostBarChart, internal to the package. Specified in
 * docs/components/line-chart-spec.md, "Legend that shows and hides series".
 *
 * A hidden series is left out of the index that everything but the legend
 * reads, so the drawing, the grid, the readout and the table cannot disagree.
 * Its place in the full list still decides its color and its other cues.
 */

export interface UseChartLegendOptions<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
> {
  /** Index over the full series list. */
  readonly all: ComputedRef<ChartIndex<TSeries, TPoint>>
  readonly interactive: () => boolean
  readonly hidden: () => readonly LineChartSeriesKey[] | undefined
  readonly defaultHidden: readonly LineChartSeriesKey[]
  readonly onChange: (hidden: LineChartSeriesKey[]) => void
  readonly dir: () => LineChartDirection
}

// The returned members are inferred: they are read by the two charts only.
export function useChartLegend<
  TSeries extends LineChartSeries,
  TPoint extends LineChartPoint,
>(options: UseChartLegendOptions<TSeries, TPoint>) {
  const { all } = options

  // ---- Hidden series ---------------------------------------------------------------------

  const hidden = useControllableState<readonly LineChartSeriesKey[]>({
    prop: options.hidden,
    defaultValue: options.defaultHidden,
    onChange: (next) => {
      options.onChange([...next])
    },
  })

  /** The index without the hidden series, which is what the chart shows. */
  const index = computed<ChartIndex<TSeries, TPoint>>(() => {
    const full = all.value
    // Keys of no series stay in the model and hide nothing.
    const kept = full.series.flatMap(({ key }, position) =>
      hidden.value.includes(key) ? [] : [position],
    )
    if (kept.length === full.series.length) return full
    const series = kept.map((position) => at(full.series, position))
    return {
      ...full,
      series,
      seriesPosition: new Map(series.map(({ key }, i) => [key, i])),
      values: kept.map((position) => at(full.values, position)),
      positions: kept,
    }
  })
  const hiddenSeries = computed(() =>
    all.value.series.filter(({ key }) => hidden.value.includes(key)),
  )
  const allHidden = computed(
    () =>
      all.value.points.length > 0 &&
      hiddenSeries.value.length > 0 &&
      index.value.series.length === 0,
  )

  function toggle(key: LineChartSeriesKey): void {
    hidden.value = hidden.value.includes(key)
      ? hidden.value.filter((entry) => entry !== key)
      : [...hidden.value, key]
  }

  // ---- Toolbar ---------------------------------------------------------------------------

  const stopKey = shallowRef<LineChartSeriesKey | undefined>()
  const hoveredKey = shallowRef<LineChartSeriesKey | undefined>()
  const focusedKey = shallowRef<LineChartSeriesKey | undefined>()

  const tabStop = computed(() => {
    const { series, seriesPosition } = all.value
    return stopKey.value !== undefined && seriesPosition.has(stopKey.value)
      ? stopKey.value
      : series[0]?.key
  })

  /** The shown series whose button has the pointer or visible focus. */
  const highlighted = computed(() => {
    const key = hoveredKey.value ?? focusedKey.value
    return key !== undefined && index.value.seriesPosition.has(key)
      ? key
      : undefined
  })
  /** `data-dimmed` for what is drawn of a series. */
  const dimmed = (key: LineChartSeriesKey) =>
    highlighted.value !== undefined && highlighted.value !== key
      ? ''
      : undefined

  /** Attributes of a legend item: a list item, or a button of the toolbar. */
  const itemAttributes = ({ key }: LineChartSeries) => {
    const isHidden = hidden.value.includes(key)
    return {
      'data-hidden': isHidden ? '' : undefined,
      ...(options.interactive() && {
        type: 'button',
        'aria-pressed': !isHidden,
        tabindex: tabStop.value === key ? 0 : -1,
      }),
    }
  }

  function keyOf({ target }: Event): LineChartSeriesKey | undefined {
    const button = target instanceof Element ? target.closest('button') : null
    return button
      ? all.value.series[Number(button.dataset['seriesIndex'])]?.key
      : undefined
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const { currentTarget, key } = event
    if (!(currentTarget instanceof Element)) return
    const buttons = Array.from(currentTarget.querySelectorAll('button'))
    const last = buttons.length - 1
    const current = buttons.findIndex((button) => button === event.target)
    const forward = options.dir() === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    let next: number
    if (key === 'Home') next = 0
    else if (key === 'End') next = last
    else if (key === 'ArrowLeft' || key === 'ArrowRight')
      // Around the ends, as in GhostToolbar.
      next = (current + (key === forward ? 1 : last)) % buttons.length
    else return
    event.preventDefault()
    buttons[next]?.focus()
  }

  /** Listeners for the toolbar element, bound with `v-on`. */
  const toolbarListeners = {
    click: (event: Event) => {
      const key = keyOf(event)
      if (key === undefined) return
      // Safari does not focus a clicked button.
      stopKey.value = key
      toggle(key)
    },
    keydown: onKeydown,
    focusin: (event: FocusEvent) => {
      const key = keyOf(event)
      stopKey.value = key
      focusedKey.value =
        event.target instanceof HTMLElement && matchesFocusVisible(event.target)
          ? key
          : undefined
    },
    focusout: () => {
      focusedKey.value = undefined
    },
    pointerover: (event: PointerEvent) => {
      // A tap leaves no pointer behind that would end the highlight.
      hoveredKey.value =
        event.pointerType === 'touch' ? undefined : keyOf(event)
    },
    pointerleave: () => {
      hoveredKey.value = undefined
    },
  }

  return {
    index,
    hiddenSeries,
    allHidden,
    dimmed,
    itemAttributes,
    toolbarListeners,
  }
}
