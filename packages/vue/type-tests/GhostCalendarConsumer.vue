<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostCalendar,
  GhostCalendarCell,
  GhostCalendarGrid,
  type CalendarDate,
  type GhostCalendarCellText,
  type GhostCalendarValue,
} from '../src'

import { markUsed } from './mark-used'

// DatePicker-style adapter: Calendar stays controlled while empty and the
// parent owns its own anchor from `select`.
const display = shallowRef<CalendarDate | null>(null)
const anchor = shallowRef<CalendarDate | null>(null)

function onSelect(date: CalendarDate) {
  anchor.value = date
}

function checkCellName(name: string): string {
  return name
}

const textOf: GhostCalendarCellText = ({ date }) => String(date.day)

function onProposal(value: GhostCalendarValue) {
  markUsed(value)
}
</script>

<template>
  <GhostCalendar
    :model-value="display"
    selection-mode="range"
    @select="onSelect"
    @update:model-value="onProposal"
  >
    <template #default="{ modelValue }">
      {{ modelValue?.toString() ?? 'empty' }}
      <!-- The function gets the props of the #cell slot. -->
      <GhostCalendarGrid
        :cell-text="({ date, today }) => (today ? `${date.day}` : undefined)"
      >
        <!-- Grid #cell slot props infer the shared cell slot type. -->
        <template #cell="{ date, accessibleLabel, today }">
          <span :title="accessibleLabel">{{ date.day }}</span>
          <span v-if="today" aria-hidden="true">•</span>
        </template>
      </GhostCalendarGrid>
      <GhostCalendarCell v-if="anchor" :date="anchor" :cell-text="textOf">
        <template #default="{ date, accessibleLabel }">
          {{ checkCellName(accessibleLabel) }}{{ date.day }}
        </template>
      </GhostCalendarCell>
    </template>
  </GhostCalendar>
</template>
