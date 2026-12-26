<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { shareText } from './chart-model'
import { partFill, partIssues } from './chart-parts'
import ChartPartSample from './ChartPartSample.vue'
import { logGhostCode } from './dev-codes'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPieChartProps, GhostPieChartSlots } from './ghost-pie-chart'
import {
  defaultPieChartMessages,
  PIE_OUTLINE_RADIUS,
  PIE_SIZE,
  pieChartModel,
  slicePath,
} from './pie-chart-model'
import { useGhostId } from './use-ghost-id'

/*
 * Headless GhostPieChart (docs/components/pie-chart-spec.md). The drawing is
 * decoration. The table is the legend, the exact values and the accessible
 * version in one, so it is always there.
 */
const props = withDefaults(
  defineProps<
    GhostPieChartProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    shape: 'donut',
    formatValue: undefined,
    locale: undefined,
    messages: undefined,
  },
)

defineSlots<GhostPieChartSlots>()

/** With this many slices each still has a pattern of its own. */
const PATTERN_COUNT = 6

const baseId = useGhostId('ghost-pie-chart')
const messages = useConfigMessages('pieChart', () => props.messages)
const text = computed(() => ({ ...defaultPieChartMessages, ...messages.value }))
const locale = useConfigLocale(props)
const numberFormat = computed(() => new Intl.NumberFormat(locale.value))
const percentFormat = computed(
  () => new Intl.NumberFormat(locale.value, { style: 'percent' }),
)
const format = (value: number) =>
  props.formatValue
    ? props.formatValue(value)
    : numberFormat.value.format(value)

const model = computed(() => pieChartModel(props.slices))

const parts = computed(() =>
  model.value.parts.map(({ slice, value, share, from, to }, index) => ({
    slice,
    fill: partFill(slice, index, baseId.value),
    path: to > from ? slicePath(from, to, props.shape) : undefined,
    missing: value === undefined,
    value: value === undefined ? text.value.noData : format(value),
    share:
      share === undefined
        ? text.value.noShare
        : shareText(share, (part) => percentFormat.value.format(part)),
  })),
)

const total = computed(() => {
  const { total: value, incomplete } = model.value
  const valueText = value === undefined ? text.value.noData : format(value)
  return {
    value,
    incomplete,
    text:
      incomplete && value !== undefined
        ? text.value.incompleteTotal(valueText)
        : valueText,
  }
})

/** The slice under the mouse, in the drawing or in the table. */
const highlighted = ref<string>()

function highlight(event: PointerEvent, key: string | undefined) {
  if (event.pointerType === 'mouse') highlighted.value = key
}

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
    () => partIssues('slices', props.slices),
    (issue) => {
      logGhostCode('GHOST235', { issue })
    },
  )
  warn(
    () =>
      model.value.parts
        .filter(({ value = 0 }) => value < 0)
        .map(({ slice }) => slice.key)
        .slice(0, 1),
    (key) => {
      logGhostCode('GHOST236', { key })
    },
  )
  watch(
    () => model.value.parts.length > PATTERN_COUNT,
    (repeats) => {
      if (repeats) {
        logGhostCode('GHOST237', { count: String(model.value.parts.length) })
      }
    },
    { immediate: true },
  )
}
</script>

<template>
  <div
    class="ghost-pie-chart"
    data-part="root"
    data-ghost-pie-chart
    :data-shape="shape"
  >
    <template v-if="parts.length > 0">
      <div
        data-part="drawing"
        aria-hidden="true"
        style="
          aspect-ratio: 1;
          display: inline-block;
          max-inline-size: 100%;
          position: relative;
          vertical-align: top;
        "
      >
        <!-- The width until CSS sets one. -->
        <div
          :style="{ inlineSize: `${PIE_SIZE}px`, maxInlineSize: '100%' }"
        ></div>
        <svg
          width="100%"
          height="100%"
          :viewBox="`0 0 ${PIE_SIZE} ${PIE_SIZE}`"
          focusable="false"
          stroke="currentColor"
          style="position: absolute; inset: 0"
        >
          <circle
            data-part="outline"
            :data-incomplete="total.incomplete ? '' : undefined"
            :cx="PIE_SIZE / 2"
            :cy="PIE_SIZE / 2"
            :r="PIE_OUTLINE_RADIUS"
            fill="none"
            :stroke-dasharray="total.incomplete ? '6 4' : undefined"
          />
          <template v-for="item in parts" :key="item.slice.key">
            <path
              v-if="item.path"
              data-part="slice"
              v-bind="item.fill.attrs"
              :data-highlighted="
                item.slice.key === highlighted ? '' : undefined
              "
              :d="item.path"
              :fill="item.fill.paint"
              fill-rule="evenodd"
              stroke-linejoin="round"
              @pointerenter="highlight($event, item.slice.key)"
              @pointerleave="highlight($event, undefined)"
            />
          </template>
        </svg>
        <!-- The largest square inside the ring. -->
        <div
          v-if="shape === 'donut'"
          data-part="center"
          style="
            position: absolute;
            inset: 30%;
            display: grid;
            place-content: center;
            text-align: center;
            pointer-events: none;
          "
        >
          <slot name="center" :total="total">{{ total.text }}</slot>
        </div>
      </div>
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
            <th scope="col">{{ text.shareColumn }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in parts"
            :key="item.slice.key"
            data-part="row"
            :data-missing="item.missing ? '' : undefined"
            :data-highlighted="item.slice.key === highlighted ? '' : undefined"
            @pointerenter="highlight($event, item.slice.key)"
            @pointerleave="highlight($event, undefined)"
          >
            <th scope="row">
              <ChartPartSample :fill="item.fill" />
              {{ item.slice.label }}
            </th>
            <td data-part="value">{{ item.value }}</td>
            <td data-part="share">{{ item.share }}</td>
          </tr>
        </tbody>
        <tfoot>
          <tr
            data-part="total"
            :data-incomplete="total.incomplete ? '' : undefined"
          >
            <th scope="row">{{ text.total }}</th>
            <td data-part="value">{{ total.text }}</td>
            <td data-part="share"></td>
          </tr>
        </tfoot>
      </table>
    </template>
    <div v-else data-part="empty">
      <slot name="empty">{{ text.empty }}</slot>
    </div>
  </div>
</template>
