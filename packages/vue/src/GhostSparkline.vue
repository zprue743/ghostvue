<script setup lang="ts">
import { isValidDomain } from '@ghostvue/core/chart-parts'
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import {
  useConfigField,
  useConfigLocale,
  useConfigMessages,
} from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostSparklineProps } from './ghost-sparkline'
import {
  SPARKLINE_HEIGHT,
  SPARKLINE_WIDTH,
  defaultSparklineSummary,
  measuredValue,
  sparklineRuns,
  summarizeSparkline,
} from './sparkline-model'

/*
 * Headless GhostSparkline (docs/components/sparkline-spec.md). A page can hold
 * hundreds, so it has no observer and no listener: a fixed viewBox stretches to
 * the size CSS gives the drawing, and the strokes do not scale with it.
 */
const props = withDefaults(
  defineProps<
    GhostSparklineProps & /* @vue-ignore */ GhostHostAttributes<'span', 'dir'>
  >(),
  {
    valueDomain: undefined,
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    messages: undefined,
  },
)

const rootRef = useTemplateRef<HTMLElement>('root')
// Server markup is LTR unless a config provider says otherwise; the browser reads
// the computed direction after mount.
const measuredDir = shallowRef<'ltr' | 'rtl'>()
const configuredDir = useConfigField('dir')
onMounted(() => {
  if (!props.dir && rootRef.value) {
    measuredDir.value =
      getComputedStyle(rootRef.value).direction === 'rtl' ? 'rtl' : 'ltr'
  }
})
const rtl = computed(
  () => (props.dir ?? measuredDir.value ?? configuredDir.value) === 'rtl',
)
const locale = useConfigLocale(props)
const messages = useConfigMessages('sparkline', () => props.messages)

// `Array.from` also visits the holes of a sparse list, which `map` skips.
const measured = computed(() => Array.from(props.values, measuredValue))
const runs = computed(() =>
  sparklineRuns(measured.value, props.valueDomain, rtl.value),
)
const summary = computed(() => {
  const format =
    props.formatValue ?? ((value: number) => value.toLocaleString(locale.value))
  return (messages.value?.summary ?? defaultSparklineSummary)(
    summarizeSparkline(props.label, measured.value, format),
  )
})

if (process.env.NODE_ENV !== 'production') {
  watch(
    () =>
      props.values.findIndex(
        (value, i) => value != null && measured.value[i] === undefined,
      ),
    (position) => {
      if (position < 0) return
      logGhostCode('GHOST257', {
        position: String(position),
        value: String(props.values[position]),
      })
    },
    { immediate: true },
  )
  watch(
    () => {
      const ends = props.valueDomain?.join(', ')
      return isValidDomain(props.valueDomain) ? undefined : ends
    },
    (domain) => {
      if (domain !== undefined) logGhostCode('GHOST258', { domain })
    },
    { immediate: true },
  )
}
</script>

<template>
  <span
    ref="root"
    class="ghost-sparkline"
    data-part="root"
    data-ghost-sparkline
    role="img"
    :aria-label="summary"
    :data-empty="runs.length === 0 ? '' : undefined"
  >
    <svg
      data-part="drawing"
      aria-hidden="true"
      focusable="false"
      :width="SPARKLINE_WIDTH"
      :height="SPARKLINE_HEIGHT"
      :viewBox="`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`"
      preserveAspectRatio="none"
      overflow="visible"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        v-for="(run, index) in runs"
        :key="index"
        :data-part="run.part"
        :d="run.d"
        :stroke-width="run.part === 'line' ? 2 : 4"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  </span>
</template>
