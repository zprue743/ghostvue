<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostMeter,
  useGhostMeter,
  type GhostMeterContext,
  type GhostMeterExposed,
  type GhostMeterLevel,
} from '../src'

import { markUsed } from './mark-used'

const meter = useTemplateRef<GhostMeterExposed>('meter')
const value = ref(3)

const { context, rootProps, indicatorProps } = useGhostMeter({
  value,
  max: () => 5,
  valueText: ({ percent }) => String(percent),
})
const level: GhostMeterLevel | null | undefined = context.value?.level

function describe({ value: given, level: at }: GhostMeterContext): string {
  return `${String(given)} ${at ?? 'none'}`
}

function count({ value: given }: GhostMeterContext): number {
  return given
}

markUsed([meter, level])
</script>

<template>
  <GhostMeter
    ref="meter"
    :value="value"
    :min="0"
    :max="5"
    :low="2"
    :high="undefined"
    :optimum="5"
    :value-text="describe"
    aria-label="Score"
  />
  <GhostMeter :value="value" value-text="Strong" aria-labelledby="name" />
  <div v-bind="rootProps"><div v-bind="indicatorProps" /></div>

  <!-- @vue-expect-error value is required. -->
  <GhostMeter aria-label="Score" />
  <!-- @vue-expect-error an unknown value belongs to GhostProgress. -->
  <GhostMeter :value="null" />
  <!-- @vue-expect-error valueText returns text. -->
  <GhostMeter :value="value" :value-text="count" />
</template>
