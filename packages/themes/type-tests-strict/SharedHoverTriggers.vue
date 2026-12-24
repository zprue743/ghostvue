<script setup lang="ts">
// Themed hover card and tooltip roots, triggers and contents keep the slot and
// prop types of the headless ones when several triggers share one.
import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
  type GhostHoverCardContentSlotProps,
  type GhostTooltipContentSlotProps,
} from '../src/components'

function acceptId(id: string | undefined): string {
  return id ?? 'none'
}

function acceptString(id: string): string {
  return id
}

const cardValue: GhostHoverCardContentSlotProps['value'] = undefined
const tooltipValue: GhostTooltipContentSlotProps['value'] = undefined
</script>

<template>
  <GhostHoverCard v-slot="{ activeValue }">
    <GhostHoverCardTrigger
      as="a"
      href="/rules/1"
      trigger-value="rule-1"
      :aria-current="acceptId(activeValue) === 'rule-1'"
    />
    <GhostToggleGroup type="multiple">
      <GhostHoverCardTrigger :as="GhostToggleGroupItem" value="bold">
        Bold
      </GhostHoverCardTrigger>
      <GhostHoverCardTrigger
        :as="GhostToggleGroupItem"
        value="italic"
        trigger-value="italic"
      >
        Italic
      </GhostHoverCardTrigger>
      <!-- @vue-expect-error GhostToggleGroupItem still needs its own value. -->
      <GhostHoverCardTrigger :as="GhostToggleGroupItem" trigger-value="plain" />
    </GhostToggleGroup>
    <!-- @vue-expect-error triggerValue is a string. -->
    <GhostHoverCardTrigger :trigger-value="1" />
    <GhostHoverCardContent v-slot="{ value }">
      {{ acceptId(value) }}
      <!-- @vue-expect-error The value is undefined without a triggerValue. -->
      {{ acceptString(value) }}
    </GhostHoverCardContent>
  </GhostHoverCard>

  <GhostTooltip v-slot="{ activeValue }">
    <!-- @vue-expect-error Nothing is active while the tooltip is closed. -->
    {{ acceptString(activeValue) }}
    <GhostTooltipTrigger trigger-value="jan" :title="acceptId(activeValue)" />
    <!-- @vue-expect-error triggerValue is a string. -->
    <GhostTooltipTrigger :trigger-value="1" />
    <GhostTooltipContent v-slot="{ value }">
      {{ acceptId(value) }}
      <!-- @vue-expect-error The value is undefined without a triggerValue. -->
      {{ acceptString(value) }}
    </GhostTooltipContent>
  </GhostTooltip>
  {{ cardValue }}{{ tooltipValue }}
</template>
