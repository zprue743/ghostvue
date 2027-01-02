<script
  setup
  lang="ts"
  generic="TEvent extends SchedulerEvent = SchedulerEvent"
>
import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import { computed, useTemplateRef } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostSchedulerAgendaSlots } from './ghost-scheduler'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useSchedulerContext } from './scheduler-context'
import { OffsetText } from './scheduler-offset-text'
import { childPart, scrollToTop } from './use-scheduler-controller'
import { useSchedulerView } from './use-scheduler-view'

/*
 * One view of a GhostSchedulerRoot: a named region with a headed section for
 * each date (docs/components/scheduler-spec.md, "Agenda"). Its events have no
 * place on an axis and no gestures, so it needs nothing of the grid.
 * Attributes go to the region, which scrolls.
 */
defineOptions({ inheritAttrs: false })

defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

defineSlots<GhostSchedulerAgendaSlots<TEvent>>()

const scheduler = useSchedulerContext<TEvent>('GhostSchedulerAgenda')
const { props: root, messages: text, format, layout, resources } = scheduler
const surface = useTemplateRef<HTMLElement>('surface')

const shown = scheduler.addView({
  name: 'agenda',
  surface,
  scrollTo: (instant) => {
    const day = view.dateOf(instant).toString()
    if (surface.value) {
      scrollToTop(
        surface.value,
        childPart(scheduler.dayElement(day), 'day-heading'),
      )
    }
  },
})
const view = useSchedulerView(scheduler, surface)

const headingTag = computed(() => `h${String(root.headingLevel)}`)
const dayHeadingId = (key: string) => scheduler.idOf(`day-${key}`)

/*
 * Each date with the texts of its shaded times and its all-day events. A
 * shaded interval is under every date that it meets, and one that ends at
 * midnight does not meet the next. Computed, because dates are slow to work
 * out and an open editor renders on every key.
 */
const days = computed(() => {
  const shaded = view.shaded.value.map((interval) => ({
    interval,
    dates: view.daysBetween(
      view.dateOf(interval.start),
      view.dateOf(interval.end.subtract({ milliseconds: 1 })),
    ),
  }))
  return layout.value.days.map((day) => ({
    day,
    shaded: shaded
      .filter(({ dates }) => dates.includes(day))
      .map(({ interval }) => view.shadedText(interval, day.date)),
    allDay: view.allDay.value.filter(({ dates }) => dates.includes(day)),
  }))
})
</script>

<template>
  <div
    v-if="shown"
    ref="surface"
    v-bind="view.surfaceAttrs()"
    role="region"
    tabindex="0"
    data-part="agenda"
  >
    <template v-if="layout.validRange">
      <section
        v-for="{ day, shaded, allDay } in days"
        :key="day.key"
        tabindex="-1"
        :aria-labelledby="dayHeadingId(day.key)"
        data-part="day"
        :data-day="day.key"
      >
        <component
          :is="headingTag"
          :id="dayHeadingId(day.key)"
          data-part="day-heading"
          >{{ format.calendarDate(day.date) }}</component
        >
        <ul
          v-if="shaded.length > 0"
          role="list"
          :aria-label="text.shadedIntervals"
          data-part="shaded-list"
        >
          <li v-for="(line, index) in shaded" :key="index">
            {{ line }}
          </li>
        </ul>
        <ul
          v-if="day.entries.length + allDay.length > 0"
          data-part="day-events"
        >
          <li
            v-for="{ event } in allDay"
            :key="event.id"
            data-part="all-day-event"
          >
            <span data-part="title"
              ><slot name="allDayEvent" :event="event">{{
                event.title
              }}</slot></span
            >{{ ' '
            }}<span data-part="time">{{
              text.allDayDates(event, format)
            }}</span>
          </li>
          <li
            v-for="entry in day.entries"
            :key="entry.id"
            v-bind="{ ...view.consumerAttrs(entry), ...view.stateAttrs(entry) }"
            tabindex="-1"
            data-part="item"
          >
            <div data-part="title">
              <slot name="event" v-bind="view.slotProps(entry)" view="agenda">{{
                entry.event.title
              }}</slot>
            </div>
            <div data-part="time">
              <OffsetText :text="scheduler.timeText(entry.event, day.date)" />
            </div>
            <div v-if="resources" data-part="resource">
              {{ scheduler.resourceOf(entry.event)?.title }}
            </div>
            <div v-if="entry.overlaps.length > 0" data-part="overlaps">
              {{ text.overlaps(entry.overlaps) }}
            </div>
            <div
              v-if="scheduler.statusText(entry.id) !== undefined"
              :id="view.idFor(entry, 'status')"
              data-part="event-status"
            >
              {{ scheduler.statusText(entry.id) }}
            </div>
            <button
              v-if="scheduler.isEditable(entry.event)"
              type="button"
              class="ghost-button"
              data-part="reschedule-button"
              data-tone="neutral"
              data-size="sm"
              :aria-describedby="
                scheduler.statusText(entry.id) !== undefined
                  ? view.idFor(entry, 'status')
                  : undefined
              "
              @click="scheduler.openReschedule(entry.id)"
            >
              {{ text.rescheduleButton
              }}<GhostVisuallyHidden>{{
                ' ' + text.rescheduleButtonContext(entry.event)
              }}</GhostVisuallyHidden>
            </button>
            <button
              v-if="scheduler.selectable.value"
              type="button"
              class="ghost-button"
              data-part="select-button"
              data-tone="neutral"
              data-size="sm"
              :aria-pressed="scheduler.isSelected(entry.id) ? 'true' : 'false'"
              :aria-label="text.selectButton(entry.event)"
              @click="scheduler.toggleSelection(entry.id)"
            >
              {{ text.selectButtonLabel }}
            </button>
          </li>
        </ul>
        <div v-else data-part="empty-day">
          <slot name="emptyDay" :date="day.date">{{ text.emptyDay }}</slot>
        </div>
      </section>
    </template>
    <div v-else data-part="empty"><slot name="empty" /></div>
  </div>
</template>
