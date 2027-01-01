<script setup lang="ts">
import { CalendarDate } from '@internationalized/date'
import { useTemplateRef } from 'vue'

import { createDateTimeline, type TimelineTick } from '@ghostvue/core/timeline'
import { GhostButton } from '@ghostvue/themes'
import { useGhostTimeline } from '@ghostvue/vue'

interface Renovation {
  title: string
  start: CalendarDate
  finish: CalendarDate
}

const renovations: Renovation[] = [
  {
    title: 'Harbor Library',
    start: new CalendarDate(2025, 3, 10),
    finish: new CalendarDate(2026, 8, 28),
  },
  {
    title: 'Mill Street School',
    start: new CalendarDate(2027, 6, 21),
    finish: new CalendarDate(2027, 9, 3),
  },
  {
    title: 'Town Hall roof',
    start: new CalendarDate(2029, 4, 2),
    finish: new CalendarDate(2029, 4, 27),
  },
  {
    title: 'Riverside Baths',
    start: new CalendarDate(2031, 1, 13),
    finish: new CalendarDate(2033, 11, 18),
  },
]

const firstDay = new CalendarDate(2025, 1, 1)
const lastDay = new CalendarDate(2034, 12, 31)
const timeline = createDateTimeline({ start: firstDay, finish: lastDay })
const { zoom, headers, zoomIn, zoomOut, fit } = useGhostTimeline({
  timeline,
  scroller: useTemplateRef<HTMLElement>('scroller'),
  defaultZoom: 0.5,
  // Leaves a year enough room for its label.
  minZoom: 0.1,
})

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    ...options,
    timeZone: 'UTC',
  })
  return (date: CalendarDate) => formatter.format(date.toDate('UTC'))
}
const formatDate = format({ dateStyle: 'medium' })
const formatMonth = format({ month: 'short' })
const formatMonthAndYear = format({ month: 'long', year: 'numeric' })

function getLabel({ unit, start }: TimelineTick<CalendarDate>, isTop: boolean) {
  if (unit === 'year') return String(start.year)
  if (unit === 'quarter') return `Q${String(Math.ceil(start.month / 3))}`
  if (unit === 'month') {
    return isTop ? formatMonthAndYear(start) : formatMonth(start)
  }
  return String(start.day)
}

/** In percent of the range, so a zoom has no style of an item to change. */
const getShare = (days: number) => `${String((days / timeline.length) * 100)}%`
const getStart = ({ start }: Renovation) => getShare(timeline.positionOf(start))
const getLength = ({ start, finish }: Renovation) =>
  getShare(timeline.positionOf(finish) + 1 - timeline.positionOf(start))

function onKeydown(event: KeyboardEvent) {
  if (event.key === '+' || event.key === '=') zoomIn()
  else if (event.key === '-') zoomOut()
}
</script>

<template>
  <div class="plan">
    <div class="actions">
      <GhostButton variant="outline" @click="zoomOut">Zoom out</GhostButton>
      <GhostButton variant="outline" @click="zoomIn">Zoom in</GhostButton>
      <GhostButton variant="ghost" @click="fit(firstDay, lastDay)">
        All years
      </GhostButton>
      <GhostButton
        v-for="{ title, start, finish } in renovations"
        :key="title"
        variant="ghost"
        @click="fit(start, finish)"
      >
        {{ title }}
      </GhostButton>
    </div>

    <div
      ref="scroller"
      class="scroller"
      role="region"
      aria-label="Renovations by date"
      tabindex="0"
      @keydown="onKeydown"
    >
      <div :style="{ inlineSize: `${String(timeline.length * zoom)}px` }">
        <!-- The list below says the dates in words. -->
        <div
          v-for="(ticks, row) in headers"
          :key="row"
          class="header"
          aria-hidden="true"
        >
          <span
            v-for="tick in ticks"
            :key="`${tick.unit} ${String(tick.from)}`"
            class="cell"
            :style="{
              insetInlineStart: `${String(tick.from * zoom)}px`,
              inlineSize: `${String((tick.to - tick.from) * zoom)}px`,
            }"
          >
            <span class="label">{{ getLabel(tick, row === 'top') }}</span>
          </span>
        </div>
        <ul class="bars">
          <li v-for="item in renovations" :key="item.title" class="row">
            <span
              class="bar"
              :style="{
                insetInlineStart: getStart(item),
                inlineSize: getLength(item),
              }"
            />
            <span class="name" :style="{ marginInlineStart: getStart(item) }">
              {{ item.title }}, {{ formatDate(item.start) }} to
              {{ formatDate(item.finish) }}
            </span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plan {
  display: grid;
  gap: var(--ghost-space-gap-md);
  min-inline-size: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.scroller {
  overflow-x: auto;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
}

.header {
  position: relative;
  block-size: 2rem;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
}

/* A label that does not fit wraps below the cell, where it is clipped. */
.cell {
  position: absolute;
  inset-block: 0;
  display: flex;
  flex-wrap: wrap;
  overflow: clip;
  border-inline-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
}

.cell::before {
  block-size: 100%;
  content: '';
}

/* Stays at the edge of the view until its cell ends. */
.label {
  position: sticky;
  inset-inline-start: 0;
  padding-inline: 0.25rem;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  line-height: 2rem;
  white-space: nowrap;
}

.bars {
  margin: 0;
  padding: var(--ghost-space-gap-sm) 0;
  list-style: none;
}

.row {
  position: relative;
  box-sizing: border-box;
  min-block-size: 3.25rem;
  padding-block: 1.375rem 0.5rem;
}

.bar {
  position: absolute;
  inset-block-start: 0.5rem;
  block-size: 0.625rem;
  min-inline-size: 3px;
  border-radius: 0.25rem;
  background: var(--ghost-action-primary-bg);
}

/* Wraps before the end of the range. */
.name {
  display: block;
  font-size: 0.875rem;
}
</style>
