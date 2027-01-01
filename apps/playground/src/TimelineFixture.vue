<script setup lang="ts">
import { CalendarDate, parseZonedDateTime } from '@internationalized/date'
import { shallowRef, useTemplateRef } from 'vue'

import {
  createDateTimeline,
  createZonedTimeline,
  type Timeline,
  type TimelineTick,
} from '@ghostvue/core/timeline'
import { useGhostTimeline } from '@ghostvue/vue'

/**
 * Test-only page for `useGhostTimeline`: ten years of days, or 60 days with
 * hours for `?hours`. `?dir=rtl`, `?plain` leaves out the motion tokens,
 * `?off` turns gestures off, and `?model` keeps the zoom outside. `?items=1000`
 * adds bars to measure frames with.
 */
const query = new URLSearchParams(window.location.search)
const dir = query.get('dir') === 'rtl' ? 'rtl' : 'ltr'
const hasHours = query.has('hours')

/** The fixture treats both kinds of date alike. */
interface AnyDate {
  toString: () => string
}

const timeline = (hasHours
  ? createZonedTimeline({
      start: parseZonedDateTime('2027-03-01T00:00[America/Chicago]'),
      end: parseZonedDateTime('2027-04-30T00:00[America/Chicago]'),
      timeZone: 'America/Chicago',
    })
  : createDateTimeline({
      start: new CalendarDate(2025, 1, 1),
      finish: new CalendarDate(2034, 12, 31),
    })) as unknown as Timeline<AnyDate>

const model = shallowRef(query.has('model') ? 36 : undefined)
/** Every value of `onZoomChange`, and the frame it came in. */
const changes: { zoom: number; frame: number }[] = []
let frame = 0
const countFrames = () => {
  frame += 1
  requestAnimationFrame(countFrames)
}
requestAnimationFrame(countFrames)

const scroller = useTemplateRef<HTMLElement>('scroller')
const axis = useGhostTimeline({
  timeline,
  scroller,
  zoom: model,
  maxZoom: hasHours ? 2000 : 120,
  zoomable: !query.has('off'),
  onZoomChange(zoom) {
    changes.push({ zoom, frame })
    if (query.has('model')) model.value = zoom
  },
})
const { zoom, headers } = axis

/** In percent of the range, so that a zoom changes no style of an item. */
const items = Array.from({ length: Number(query.get('items')) }, (_, i) => ({
  insetBlockStart: `${String((i % 40) * 12)}px`,
  insetInlineStart: `${String((((i * 37) % timeline.length) / timeline.length) * 100)}%`,
  inlineSize: `${String((20 / timeline.length) * 100)}%`,
}))

/** Position of a date that the anchor tests mark in the page. */
const marked = shallowRef<number>()

const cellStyle = (tick: TimelineTick<AnyDate>) => ({
  insetInlineStart: `${String(tick.from * zoom.value)}px`,
  inlineSize: `${String((tick.to - tick.from) * zoom.value)}px`,
})

// For tests/e2e/ghost-timeline.spec.ts.
Object.assign(window, {
  timelineFixture: { axis, timeline, scroller, marked, changes },
})
</script>

<template>
  <main
    class="ghost-theme"
    :style="
      query.has('plain')
        ? { '--ghost-motion-spring-gentle-duration': 'initial' }
        : undefined
    "
  >
    <div
      ref="scroller"
      data-testid="scroller"
      class="scroller"
      role="region"
      aria-label="Timeline"
      tabindex="0"
      :dir="dir"
    >
      <div :style="{ inlineSize: `${String(timeline.length * zoom)}px` }">
        <div
          v-for="(ticks, row) in headers"
          :key="row"
          :data-testid="row"
          class="header"
        >
          <span
            v-for="tick in ticks"
            :key="`${tick.unit} ${String(tick.from)}`"
            class="cell"
            :data-unit="tick.unit"
            :style="cellStyle(tick)"
          />
        </div>
        <div class="header">
          <i
            v-if="marked !== undefined"
            data-testid="mark"
            class="mark"
            :style="{ insetInlineStart: `${String(marked * zoom)}px` }"
          />
        </div>
        <div v-if="items.length" class="items">
          <i v-for="(item, i) in items" :key="i" class="item" :style="item" />
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
.scroller {
  inline-size: 800px;
  margin: 40px;
  overflow: auto;
  border: 3px solid;
}

.header {
  position: relative;
  block-size: 32px;
}

.cell {
  position: absolute;
  inset-block: 0;
  box-sizing: border-box;
  border-inline-start: 1px solid;
}

.mark {
  position: absolute;
  inline-size: 0;
  block-size: 32px;
}

.items {
  position: relative;
  block-size: 480px;
  overflow: clip;
}

.item {
  position: absolute;
  block-size: 10px;
  background: currentcolor;
}
</style>
