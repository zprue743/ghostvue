<script setup lang="ts">
import {
  GhostSparkline,
  type GhostSparklineMessages,
  type GhostSparklineProps,
  type GhostSparklineSummary,
} from '../src'

import { markUsed } from './mark-used'

// Readonly data with gaps, as it comes out of a map over the weeks.
const weeks = [4, 5, null, undefined, 6] as const
const domain = [0, 10] as const
const summary = (facts: GhostSparklineSummary) =>
  `${facts.label}: ${facts.last ?? 'none'}`
const messages: Partial<GhostSparklineMessages> = { summary }
const props: GhostSparklineProps = { label: 'Closures', values: weeks }

markUsed(messages, props)
</script>

<template>
  <GhostSparkline label="Closures" :values="weeks" />
  <GhostSparkline
    id="trend"
    class="trend"
    label="Closures"
    :values="weeks"
    :value-domain="domain"
    :format-value="(value) => value.toFixed(1)"
    :messages="messages"
    locale="de-DE"
    dir="rtl"
    aria-hidden="true"
  />
  <!-- @vue-expect-error Values are numbers, never text. -->
  <GhostSparkline label="Closures" :values="['4', '5']" />
  <!-- @vue-expect-error The label is required: it names the image. -->
  <GhostSparkline :values="weeks" />
</template>
