<script setup lang="ts">
// `cellText` on the grid and on a cell that the application places, headless
// and themed: the function gets the props of the `#cell` slot.
import {
  GhostCalendarCell as GhostHeadlessCalendarCell,
  GhostCalendarGrid as GhostHeadlessCalendarGrid,
  type CalendarDate,
  type GhostCalendarCellText,
} from '@ghostvue/vue'

import {
  GhostCalendarCell,
  GhostCalendarGrid,
  type GhostCalendarCellText as GhostThemedCalendarCellText,
} from '../src/components'

defineProps<{ date: CalendarDate }>()

const textOf: GhostCalendarCellText = ({ date, outsideMonth }) =>
  outsideMonth ? undefined : `${String(date.day)} Yoga`
const themedTextOf: GhostThemedCalendarCellText = textOf
</script>

<template>
  <GhostHeadlessCalendarGrid :cell-text="textOf" />
  <GhostHeadlessCalendarGrid :cell-text="({ date: day }) => String(day.day)" />
  <GhostHeadlessCalendarCell :date="date" :cell-text="textOf" />

  <GhostCalendarGrid :cell-text="themedTextOf" />
  <GhostCalendarGrid :cell-text="({ date: day }) => String(day.day)" />
  <GhostCalendarCell :date="date" :cell-text="themedTextOf" />

  <!-- @vue-expect-error -- the function returns text, not a number. -->
  <GhostHeadlessCalendarGrid :cell-text="() => 15" />
  <!-- @vue-expect-error -- the function returns text, not a number. -->
  <GhostCalendarGrid :cell-text="() => 15" />
</template>
