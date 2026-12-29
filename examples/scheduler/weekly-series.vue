<script setup lang="ts">
import { computed, onMounted, shallowRef, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  CalendarDate,
  GhostScheduler,
  parseZonedDateTime,
  toZoned,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerInterval,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerView,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * Two weekly appointments and one that happens once. The scheduler knows only
 * events, so this page makes an event for each week, with its own ID. When
 * one of them is moved, the page asks in its own dialog which weeks to change,
 * and saves the answer. "Never mind" is the `canceled` outcome: the editor
 * keeps its draft and nothing is announced.
 *
 * `start.add({ weeks: n })` keeps the local time when the clocks change: the
 * Monday after March 14, 2027 is still at 9:00 AM. It has two traps:
 *
 * - Always add to the first date, never to the previous one. With months,
 *   January 31 gives February 28, and from there every month gets the 28th.
 * - A time that the clocks skip moves on: 2:30 AM becomes 3:30 AM on that day.
 *
 * Rules with exceptions and end dates (RFC 5545) belong on your server, where
 * invitations and reminders need the same answer.
 */

const zone = 'America/Chicago'
const at = (value: string): ZonedDateTime =>
  parseZonedDateTime(`${value}[${zone}]`)

/* From week `from` on, a series is what its week `week` says. */
interface Rule extends SchedulerInterval {
  readonly from: number
  readonly week: number
}

interface Series {
  readonly id: string
  readonly title: string
  /** How many weeks it runs. */
  readonly weeks: number
  /** Sorted by `from`. The first one is from week 0. */
  readonly rules: readonly Rule[]
  /** Weeks that were moved on their own. */
  readonly changes: ReadonlyMap<number, SchedulerInterval>
}

const series = shallowRef<readonly Series[]>([
  {
    id: 'sync',
    title: 'Weekly sync',
    weeks: 12,
    rules: [
      {
        from: 0,
        week: 0,
        start: at('2027-03-01T09:00'),
        end: at('2027-03-01T09:45'),
      },
    ],
    changes: new Map(),
  },
  {
    id: 'stock',
    title: 'Stock count',
    weeks: 12,
    rules: [
      {
        from: 0,
        week: 0,
        start: at('2027-03-04T16:00'),
        end: at('2027-03-04T17:30'),
      },
    ],
    changes: new Map(),
  },
])

const single = shallowRef<readonly SchedulerEvent[]>([
  {
    id: 'fire-drill',
    title: 'Fire drill',
    start: at('2027-03-10T14:00'),
    end: at('2027-03-10T14:30'),
    editable: true,
  },
])

interface Occurrence extends SchedulerEvent {
  readonly seriesId: string
  readonly week: number
}

/* What a rule gives for one of its weeks, before or after its own `week`. */
function inWeek(rule: Rule, week: number): SchedulerInterval {
  const start = rule.start.add({ weeks: week - rule.week })
  // The length is elapsed time, as in the scheduler's own editor.
  const milliseconds = rule.end.compare(rule.start)
  return { start, end: start.add({ milliseconds }) }
}

/* Every week of a series. The ID says which week it is, so it is stable. */
function occurrencesOf(entry: Series): Occurrence[] {
  const { id, title, weeks, rules, changes } = entry
  return rules.flatMap((rule, index) => {
    const until = rules[index + 1]?.from ?? weeks
    return Array.from({ length: until - rule.from }, (_, offset) => {
      const week = rule.from + offset
      return {
        id: `${id}-${String(week)}`,
        seriesId: id,
        week,
        title,
        editable: true,
        ...(changes.get(week) ?? inWeek(rule, week)),
      }
    })
  })
}

const monday = shallowRef(new CalendarDate(2027, 3, 8))
const range = computed<SchedulerInterval>(() => ({
  start: toZoned(monday.value, zone),
  end: toZoned(monday.value.add({ weeks: 1 }), zone),
}))

const occurrences = computed(() =>
  series.value
    .flatMap(occurrencesOf)
    .filter(
      ({ start, end }) =>
        start.compare(range.value.end) < 0 &&
        range.value.start.compare(end) < 0,
    ),
)

const events = computed<readonly SchedulerEvent[]>(() => [
  ...occurrences.value,
  ...single.value,
])

type Scope = 'one' | 'following' | 'all'

/* The series after its week `week` was moved to `moved`. */
function change(
  entry: Series,
  week: number,
  moved: SchedulerInterval,
  scope: Scope,
): Series {
  const { rules, changes } = entry
  if (scope === 'one') {
    return { ...entry, changes: new Map(changes).set(week, moved) }
  }
  const from = scope === 'all' ? 0 : week
  return {
    ...entry,
    rules: [
      ...rules.filter((rule) => rule.from < from),
      { ...moved, from, week },
    ],
    // Weeks that were moved on their own follow the new rule too.
    changes: new Map([...changes].filter(([changed]) => changed < from)),
  }
}

const asking = shallowRef(false)
const question = shallowRef({ title: '', from: '', to: '' })
let answer: ((scope: Scope | undefined) => void) | undefined

const timeFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: zone,
})

/* Opens the dialog and waits for a button. Closing it gives `undefined`. */
function askScope(
  title: string,
  request: SchedulerRequest,
): Promise<Scope | undefined> {
  question.value = {
    title,
    from: timeFormat.format(request.original.start.toDate()),
    to: timeFormat.format(request.proposed.start.toDate()),
  }
  asking.value = true
  return new Promise((resolve) => {
    answer = resolve
  })
}

function choose(scope?: Scope): void {
  asking.value = false
  answer?.(scope)
  answer = undefined
}

async function requestReschedule(
  request: SchedulerRequest,
): Promise<SchedulerOutcome> {
  const { eventId, proposed } = request
  const moved = occurrences.value.find(({ id }) => id === eventId)
  if (moved) {
    const scope = await askScope(moved.title, request)
    if (!scope) return { status: 'canceled' }
    series.value = series.value.map((entry) =>
      entry.id === moved.seriesId
        ? change(entry, moved.week, proposed, scope)
        : entry,
    )
  } else {
    single.value = single.value.map((event) =>
      event.id === eventId ? { ...event, ...proposed } : event,
    )
  }
  return { status: 'accepted' }
}

function showWeek(weeks: number): void {
  monday.value = monday.value.add({ weeks })
}

const dayFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

const view = shallowRef<SchedulerView>('timeline')

// The timeline of a week starts at midnight, so go to the first morning.
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
onMounted(() => {
  scheduler.value?.scrollToTime(range.value.start.set({ hour: 8 }))
})

// Both dialogs teleport here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="weekly-series ghost-themed-scope">
    <div class="weekly-series__toolbar">
      <div class="weekly-series__weeks">
        <GhostButton
          size="sm"
          tone="neutral"
          variant="outline"
          @click="showWeek(-1)"
          >Previous week</GhostButton
        >
        <GhostButton
          size="sm"
          tone="neutral"
          variant="outline"
          @click="showWeek(1)"
          >Next week</GhostButton
        >
      </div>
      <GhostSegmentedControl v-model="view" aria-label="View" size="sm">
        <GhostSegmentedControlItem value="timeline"
          >Timeline</GhostSegmentedControlItem
        >
        <GhostSegmentedControlItem value="agenda"
          >Agenda</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
    </div>
    <!-- A heading, because the days of the agenda are headings below it. -->
    <div role="status">
      <h2 class="weekly-series__heading">
        Week of {{ dayFormat.format(monday.toDate('UTC')) }}
      </h2>
    </div>
    <GhostScheduler
      ref="scheduler"
      aria-label="Appointments of the week"
      :events="events"
      :time-zone="zone"
      :range="range"
      :view="view"
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    />

    <!-- Escape and a click outside close it, which is "never mind" too. -->
    <GhostDialog :open="asking" @update:open="choose()">
      <GhostDialogOverlay :portal-to="portalHost ?? 'body'" />
      <GhostDialogContent :portal-to="portalHost ?? 'body'">
        <GhostDialogTitle>Move {{ question.title }}</GhostDialogTitle>
        <GhostDialogDescription>
          From {{ question.from }} to {{ question.to }}. Which weeks do you want
          to change?
        </GhostDialogDescription>
        <div class="weekly-series__scopes">
          <GhostButton @click="choose('one')">Only this one</GhostButton>
          <GhostButton variant="outline" @click="choose('following')"
            >This and the following</GhostButton
          >
          <GhostButton variant="outline" @click="choose('all')"
            >All of them</GhostButton
          >
          <GhostButton tone="neutral" variant="ghost" @click="choose()"
            >Cancel</GhostButton
          >
        </div>
      </GhostDialogContent>
    </GhostDialog>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.weekly-series {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.weekly-series__toolbar,
.weekly-series__weeks {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.weekly-series__toolbar {
  justify-content: space-between;
}

.weekly-series__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  font-weight: var(--ghost-type-weight-semibold, 600);
  margin: 0;
}

.weekly-series__scopes {
  display: grid;
  gap: var(--ghost-space-gap-sm, 0.5rem);
  margin-block-start: var(--ghost-space-stack-md, 1rem);
}
</style>
