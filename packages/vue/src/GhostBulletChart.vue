<script setup lang="ts">
import { INCOMPLETE_MARK_OFFSET, percent } from '@ghostvue/core/chart-parts'
import { computed, watch } from 'vue'

import {
  bulletChartIssues,
  bulletChartModel,
  defaultBulletChartMessages,
} from './bullet-chart-model'
import { partFill } from './chart-parts'
import ChartPartSample from './ChartPartSample.vue'
import { logGhostCode } from './dev-codes'
import type {
  GhostBulletChartProps,
  GhostBulletChartSlots,
} from './ghost-bullet-chart'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostId } from './use-ghost-id'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Headless GhostBulletChart (docs/components/bullet-chart-spec.md). The bar is
 * decoration, and the table has every number. Boxes are placed in percent from
 * the inline start, so the bar mirrors with the text and needs no measurement;
 * SVG inside them paints the fills, which forced colors would take from CSS
 * backgrounds.
 */
const props = withDefaults(
  defineProps<
    GhostBulletChartProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    target: undefined,
    ranges: () => [],
    max: undefined,
    details: 'visible',
    formatValue: undefined,
    locale: undefined,
    messages: undefined,
  },
)

defineSlots<GhostBulletChartSlots>()

const baseId = useGhostId('ghost-bullet-chart')
const messages = useConfigMessages('bulletChart', () => props.messages)
const text = computed(() => ({
  ...defaultBulletChartMessages,
  ...messages.value,
}))
const locale = useConfigLocale(props)
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const format = (value: number) =>
  props.formatValue
    ? props.formatValue(value)
    : numberFormat.value.format(value)

const model = computed(() => bulletChartModel(props))

const parts = computed(() =>
  model.value.parts.map((part, index) => ({
    ...part,
    fill: partFill(part.segment, index, baseId.value),
  })),
)

/** A box from one value to another, across the bar's whole height. */
function box(from: number, to: number) {
  const { max } = model.value
  return {
    position: 'absolute' as const,
    boxSizing: 'border-box' as const,
    insetBlock: '0',
    insetInlineStart: percent(from, max),
    inlineSize: percent(to - from, max),
  }
}

/** Ranges stay in view above and below the bar. */
const barInset = computed(() => (model.value.ranges.length > 0 ? '25%' : '0'))

/** The filled boxes: the ranges, and the segments over them. */
const fills = computed(() => {
  const { ranges, max } = model.value
  const drawn = parts.value.filter(({ from, to }) => to > from)
  return [
    ...ranges
      .filter(({ from }) => from < max)
      .map(({ range, from }, index) => ({
        key: `range-${String(index)}`,
        attrs: { 'data-part': 'range', 'data-range-index': index },
        style: {
          ...box(from, Math.min(range.to, max)),
          borderInlineEnd: '1px solid',
        },
        // Lighter toward the end.
        rect: { fill: 'currentColor', 'fill-opacity': 0.28 - index / 10 },
      })),
    ...drawn.map((segment, i) => {
      const style = box(segment.from, segment.to)
      return {
        key: `segment-${segment.segment.key}`,
        attrs: { 'data-part': 'segment', ...segment.fill.attrs },
        style: {
          ...style,
          insetBlock: barInset.value,
          // A pixel of the surface sets it off from the next one.
          inlineSize:
            i < drawn.length - 1
              ? `calc(${style.inlineSize} - 1px)`
              : style.inlineSize,
          minInlineSize: '1px',
        },
        // Half of the outline is outside the box, and cut off.
        rect: {
          fill: segment.fill.paint,
          stroke: 'currentColor',
          'stroke-width': 2,
        },
      }
    }),
  ]
})

const incompleteMark = computed(() => {
  const { incomplete, drawable } = model.value
  const end = parts.value[parts.value.length - 1]?.to
  if (!incomplete || !drawable || end === undefined) return undefined
  return {
    ...box(end, end),
    insetBlock: barInset.value,
    marginInlineStart: `${String(INCOMPLETE_MARK_OFFSET)}px`,
    borderInlineStart: '2px dashed',
  }
})

const targetMark = computed(() => {
  const { target, max } = model.value
  if (!target || target.value < 0 || target.value > max) return undefined
  return {
    ...box(target.value, target.value),
    // Taller than the bar, and centered on its value: 3 pixels and the casing.
    insetBlock: '-4px',
    blockSize: 'calc(100% + 8px)',
    inlineSize: '5px',
    marginInlineStart: '-2.5px',
  }
})

/** The total, or what stands in for it, as the table says it. */
const totalText = computed(() => {
  const { total, incomplete, clipped, max } = model.value
  if (total === undefined) return text.value.noData
  const value = incomplete
    ? text.value.incompleteTotal(format(total))
    : format(total)
  return clipped ? text.value.beyondScale(value, format(max)) : value
})

/** The rows below the segments. */
const foot = computed(() => {
  const { incomplete, target, comparison, ranges } = model.value
  const rows: { attrs: object; name: string; value: string }[] = []
  if (parts.value.length > 1) {
    rows.push({
      attrs: {
        'data-part': 'total',
        'data-incomplete': incomplete ? '' : undefined,
      },
      name: text.value.total,
      value: totalText.value,
    })
  }
  if (target) {
    rows.push({
      attrs: { 'data-part': 'row' },
      name: target.label,
      value: format(target.value),
    })
  }
  if (target && comparison) {
    const { state, difference } = comparison
    rows.push({
      attrs: { 'data-part': 'comparison' },
      name: text.value.comparison(target),
      value:
        state === 'reached'
          ? text.value.reached
          : text.value[state](format(difference)),
    })
  }
  ranges.forEach(({ range, from, holdsTotal }, index) => {
    rows.push({
      attrs: {
        'data-part': 'row',
        'data-range-index': index,
        'data-current': holdsTotal ? '' : undefined,
      },
      name: range.label,
      value: text.value.rangeText(format(from), format(range.to), holdsTotal),
    })
  })
  return rows
})

if (process.env.NODE_ENV !== 'production') {
  const warn = (messages: () => string[], log: (message: string) => void) => {
    watch(
      messages,
      (current, previous = []) => {
        for (const message of current) {
          if (!previous.includes(message)) log(message)
        }
      },
      { immediate: true },
    )
  }
  warn(
    () => bulletChartIssues(props),
    (issue) => {
      logGhostCode('GHOST232', { issue })
    },
  )
  warn(
    () => {
      const { clipped, target, max } = model.value
      return [
        ...(clipped ? ['total'] : []),
        ...(target && target.value > max ? ['target'] : []),
      ]
    },
    (amount) => {
      logGhostCode('GHOST233', { amount, max: String(props.max) })
    },
  )
  warn(
    () =>
      model.value.parts
        .filter(({ value = 0 }) => value < 0)
        .map(({ segment }) => segment.key)
        .slice(0, 1),
    (key) => {
      logGhostCode('GHOST234', { key })
    },
  )
}
</script>

<template>
  <div
    class="ghost-bullet-chart"
    data-part="root"
    data-ghost-bullet-chart
    :data-comparison="model.comparison?.state"
  >
    <template v-if="parts.length > 0">
      <div
        data-part="bar"
        aria-hidden="true"
        :data-clipped="model.clipped ? '' : undefined"
        style="position: relative"
      >
        <!-- Everything else is placed on the bar, so this gives it a height
             until CSS does. -->
        <div style="block-size: 24px; max-block-size: 100%"></div>
        <div
          v-for="fill in fills"
          :key="fill.key"
          v-bind="fill.attrs"
          :style="fill.style"
        >
          <svg
            width="100%"
            height="100%"
            focusable="false"
            style="display: block"
          >
            <rect width="100%" height="100%" v-bind="fill.rect" />
          </svg>
        </div>
        <div
          v-if="incompleteMark"
          data-part="incomplete-mark"
          :style="incompleteMark"
        />
        <!-- The casing is the svg's own stroke, so CSS can change it. -->
        <svg
          v-if="targetMark"
          data-part="target"
          focusable="false"
          stroke="Canvas"
          :style="targetMark"
        >
          <rect
            x="1"
            width="3"
            height="100%"
            fill="currentColor"
            stroke-width="2"
            paint-order="stroke"
          />
        </svg>
      </div>
      <div :style="details === 'hidden' ? visuallyHiddenStyle : undefined">
        <table data-part="table">
          <caption>
            {{
              label
            }}
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ text.partColumn }}</th>
              <th scope="col">{{ text.valueColumn }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in parts"
              :key="item.segment.key"
              data-part="row"
              :data-missing="item.value === undefined ? '' : undefined"
            >
              <th scope="row">
                <ChartPartSample :fill="item.fill" />
                {{ item.segment.label }}
              </th>
              <td>
                {{
                  parts.length === 1
                    ? totalText
                    : item.value === undefined
                      ? text.noData
                      : format(item.value)
                }}
              </td>
            </tr>
          </tbody>
          <tfoot v-if="foot.length > 0">
            <tr v-for="(row, index) in foot" :key="index" v-bind="row.attrs">
              <th scope="row">{{ row.name }}</th>
              <td>
                <span dir="auto">{{ row.value }}</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </template>
    <div v-else data-part="empty">
      <slot name="empty">{{ text.empty }}</slot>
    </div>
  </div>
</template>
