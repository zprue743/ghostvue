<script setup lang="ts">
import {
  computed,
  shallowRef,
  useTemplateRef,
  watch,
  type FunctionalComponent,
  type VNode,
} from 'vue'

import { flag, position, useGanttContext } from './gantt-context'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGanttPrint } from './use-gantt-print'

/*
 * The days beside the table: their header, and the plot with everything that is
 * drawn on them. Hidden from assistive technology as a whole, because the table
 * says all of it.
 *
 * Layout is left to CSS: bars, markers, links and labels carry whole days as
 * custom properties (`--ghost-gantt-offset`, `--ghost-gantt-days`, …), so the markup
 * is the same on the server and the client. What there are many of is best placed
 * in shares of `--ghost-gantt-range-days`. Then a zoom changes two elements, the
 * header and the plot. A stylesheet that multiplies by `--ghost-gantt-day-width` works too, but
 * every element that inherits it has to be styled again in each frame.
 */
defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const slots = defineSlots<{
  /** What is drawn on the days: `GhostGanttGrid`, `GhostGanttLinks`, `GhostGanttBars`. */
  default?(): unknown
}>()

const { gantt, split } = useGanttContext('GhostGanttTimeline')
const { axis } = gantt
useGanttPrint(axis)

/**
 * Renders on its own, so that a scroll or a zoom, which render this part, leave every
 * bar alone. The slot is a prop, because a nested slot would render with this part
 * unless the application's template has only fixed slots.
 */
const PlotContent: FunctionalComponent<{ content: typeof slots.default }> = ({
  content,
}) => content?.() as VNode[] | undefined

/** Whether the stylesheet places by shares, which GhostVue's own does. */
const hasShares = shallowRef(false)
watch(
  gantt.plotElement,
  (plot) => {
    hasShares.value =
      plot !== null &&
      getComputedStyle(plot).getPropertyValue('--_ghost-gantt-share') !== ''
  },
  { flush: 'post' },
)
/** What sets the width, once it is a number. */
const size = computed(() => {
  const day = axis.width.value
  return day === undefined
    ? {}
    : {
        day: { '--ghost-gantt-day-width': `${String(day)}px` },
        plot: { inlineSize: `${String(day * axis.length.value)}px` },
      }
})

// ---- Other units in the header ------------------------------------------------------

/*
 * The old cells fade out over the new ones. They are copies in the header, so they
 * go on with a zoom. What fades, and how long, is up to CSS. Without it they are
 * gone before the browser paints.
 */
const header = useTemplateRef<HTMLElement>('header')
watch(
  () => axis.header.value.units,
  (units, before) => {
    for (const [row, name] of [
      'data-gantt-month',
      'data-gantt-day',
    ].entries()) {
      const { value: element } = header
      if (!element || units[row] === before[row]) continue
      const old = document.createElement('div')
      old.setAttribute('data-gantt-fade', name.slice(11))
      for (const cell of element.querySelectorAll(`:scope > [${name}]`)) {
        old.append(cell.cloneNode(true))
      }
      element.append(old)
      const remove = () => {
        old.remove()
      }
      // jsdom has no animations.
      const fades = 'getAnimations' in old ? old.getAnimations() : []
      void Promise.all(fades.map(({ finished }) => finished)).then(
        remove,
        remove,
      )
    }
  },
)
</script>

<template>
  <div
    v-if="gantt.hasTimeline.value && split.only.value !== 'table'"
    aria-hidden="true"
    data-part="timeline"
    :data-gantt-unit="axis.header.value.units[1]"
    :data-gantt-drag="flag(axis.canDrag.value)"
    :data-gantt-link-handles="flag(gantt.hasLinkHandles.value)"
    :style="[
      { '--ghost-gantt-rows': String(gantt.visibleRows.value.length) },
      !hasShares && size.day,
    ]"
  >
    <div
      ref="header"
      data-part="header"
      :style="hasShares ? size.plot : undefined"
    >
      <span
        v-for="cell in axis.header.value.upper"
        :key="cell.offset"
        data-gantt-month
        :style="position(cell.offset, cell.days)"
        ><span data-gantt-label>{{ cell.label }}</span></span
      >
      <span
        v-for="cell in axis.header.value.lower"
        :key="cell.offset"
        data-gantt-day
        :style="position(cell.offset, cell.days)"
        ><span data-gantt-label>{{ cell.label }}</span></span
      >
    </div>
    <!-- As wide as the days of the range: what is in it is measured against it. -->
    <div :ref="gantt.plotRef" data-part="plot" :style="size.plot">
      <PlotContent :content="slots.default" />
    </div>
  </div>
</template>
