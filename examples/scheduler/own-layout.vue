<script setup lang="ts">
import {
  computed,
  defineComponent,
  shallowRef,
  useTemplateRef,
  watch,
  type SlotsType,
} from 'vue'

import {
  GhostButton,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import {
  GhostSchedulerAgenda,
  GhostSchedulerDays,
  GhostSchedulerEditor,
  GhostSchedulerRoot,
  GhostSchedulerTimeline,
  parseZonedDateTime,
  useGhostScheduler,
  type SchedulerEvent,
  type SchedulerExposed,
  type SchedulerOutcome,
  type SchedulerRequest,
  type SchedulerResource,
  type UseGhostSchedulerReturn,
  type ZonedDateTime,
} from '@ghostvue/vue'
import '@ghostvue/themes/recipes/scheduler.css'

/*
 * A booking desk that arranges every part itself: its toolbar, the view and a
 * panel of bookings to confirm are all inside one `GhostSchedulerRoot`. The
 * root has the props and the state, so the page only decides which view is
 * there and where it goes. Parts can be in elements of the page.
 *
 * The panel is the page's own. It reads the shown events with
 * `useGhostScheduler()`, sends the focus to one and opens the editor for it.
 */

interface Booking extends SchedulerEvent {
  readonly room: string
  readonly confirmed: boolean
}

interface Room extends SchedulerResource {
  readonly seats: number
}

const zone = 'America/Chicago'
const at = (date: number, time: string): ZonedDateTime =>
  parseZonedDateTime(
    `2027-06-${String(date).padStart(2, '0')}T${time}[${zone}]`,
  )

const rooms: readonly Room[] = [
  { id: 'hall', title: 'Hall', seats: 80 },
  { id: 'studio', title: 'Studio', seats: 12 },
]

const booking = (
  id: string,
  title: string,
  room: string,
  start: ZonedDateTime,
  end: ZonedDateTime,
  confirmed = true,
): Booking => ({ id, title, room, start, end, confirmed, editable: true })

const bookings = shallowRef<readonly Booking[]>([
  booking('yoga', 'Yoga', 'studio', at(8, '09:00'), at(8, '10:00')),
  booking('choir', 'Choir', 'hall', at(8, '10:00'), at(8, '12:00'), false),
  booking('pottery', 'Pottery', 'studio', at(8, '11:00'), at(8, '13:00')),
  booking('chess', 'Chess club', 'hall', at(8, '13:00'), at(8, '15:00')),
  booking('dance', 'Dance', 'hall', at(9, '09:30'), at(9, '11:00'), false),
  booking('repair', 'Repair café', 'studio', at(9, '12:00'), at(9, '14:30')),
  booking('blood', 'Blood drive', 'hall', at(10, '10:00'), at(10, '14:00')),
])

const seats = new Map(rooms.map((room) => [room.id, room.seats]))
const roomOf = ({ room }: Booking) => room
/* The panel says the same in words. */
const marksOf = ({ confirmed }: Booking) =>
  confirmed ? undefined : { 'data-unconfirmed': '' }

/* Each view with the times that it shows. */
const views = {
  rooms: { name: 'Rooms', start: at(8, '08:00'), end: at(8, '16:00') },
  days: { name: 'Days', start: at(8, '00:00'), end: at(11, '00:00') },
  list: { name: 'List', start: at(8, '00:00'), end: at(11, '00:00') },
} as const
const view = shallowRef<keyof typeof views>('rooms')
const range = computed(() => views[view.value])

/* The methods are on the root. Open the days at 8 AM and not at midnight. */
const scheduler = useTemplateRef<SchedulerExposed>('scheduler')
watch(
  range,
  ({ start }) => {
    scheduler.value?.scrollToTime(start.set({ hour: 8 }))
  },
  { flush: 'post' },
)

function requestReschedule({
  eventId,
  proposed,
  resource,
}: SchedulerRequest): SchedulerOutcome {
  const room = resource?.proposed ?? ''
  const taken = bookings.value.find(
    (other) =>
      other.id !== eventId &&
      other.room === room &&
      proposed.start.compare(other.end) < 0 &&
      other.start.compare(proposed.end) < 0,
  )
  if (taken) {
    return { status: 'rejected', message: `${taken.title} has that room then.` }
  }
  bookings.value = bookings.value.map((item) =>
    item.id === eventId ? { ...item, ...proposed, room } : item,
  )
  return { status: 'accepted' }
}

interface DeskPanelSlot extends Pick<
  UseGhostSchedulerReturn,
  'format' | 'openReschedule'
> {
  readonly waiting: readonly Booking[]
  readonly confirm: (booking: Booking) => void
}

/*
 * In an app this is a file of its own, with the panel as its template.
 * `useGhostScheduler()` works in every component inside GhostSchedulerRoot.
 */
const DeskPanel = defineComponent({
  slots: Object as SlotsType<{ default: (panel: DeskPanelSlot) => unknown }>,
  setup(_props, { slots }) {
    const { announce, events, focusEvent, format, openReschedule } =
      useGhostScheduler<Booking>()
    const waiting = computed(() =>
      events.value.filter(({ confirmed }) => !confirmed),
    )

    function confirm({ id, title }: Booking): void {
      bookings.value = bookings.value.map((item) =>
        item.id === id ? { ...item, confirmed: true } : item,
      )
      announce(`${title} is confirmed.`)
      // Its button goes away, so the focus goes to the booking.
      focusEvent(id)
    }

    return () =>
      slots.default({ waiting: waiting.value, confirm, format, openReschedule })
  },
})

// The editor teleports here, inside the theme scope.
const portalHost = useTemplateRef<HTMLElement>('portalHost')
</script>

<template>
  <div class="desk ghost-themed-scope">
    <h2 id="desk-heading" class="desk__heading">Booking desk</h2>
    <GhostSchedulerRoot
      ref="scheduler"
      class="desk__scheduler"
      aria-labelledby="desk-heading"
      :events="bookings"
      :time-zone="zone"
      :range="range"
      :resources="rooms"
      :event-resource="roomOf"
      :event-attrs="marksOf"
      reassignable
      resizable
      :request-reschedule="requestReschedule"
      :portal-to="portalHost ?? 'body'"
    >
      <GhostSegmentedControl
        v-model="view"
        class="desk__views"
        aria-label="View"
        size="sm"
      >
        <GhostSegmentedControlItem
          v-for="({ name }, value) in views"
          :key="value"
          :value="value"
          >{{ name }}</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>

      <!-- One view at a time. Only the events move between them. -->
      <div class="desk__view">
        <GhostSchedulerTimeline v-if="view === 'rooms'">
          <template #resource="{ resource }">
            {{ resource.title }}
            <span class="desk__seats">{{ seats.get(resource.id) }} seats</span>
          </template>
        </GhostSchedulerTimeline>
        <GhostSchedulerDays v-else-if="view === 'days'" />
        <GhostSchedulerAgenda v-else />
      </div>

      <DeskPanel v-slot="{ confirm, format, openReschedule, waiting }">
        <aside class="desk__panel" aria-labelledby="desk-panel-heading">
          <h3 id="desk-panel-heading" class="desk__heading">To confirm</h3>
          <p v-if="waiting.length === 0" class="desk__note">
            Every booking shown is confirmed.
          </p>
          <ul v-else class="desk__list">
            <li v-for="item in waiting" :key="item.id" class="desk__item">
              <strong>{{ item.title }}</strong>
              <span class="desk__note"
                >{{ format.date(item.start) }},
                {{ format.time(item.start) }}</span
              >
              <span class="desk__actions">
                <GhostButton
                  size="sm"
                  :aria-label="`Confirm ${item.title}`"
                  @click="confirm(item)"
                  >Confirm</GhostButton
                >
                <GhostButton
                  size="sm"
                  tone="neutral"
                  variant="outline"
                  :aria-label="`Move ${item.title}`"
                  @click="openReschedule(item.id)"
                  >Move</GhostButton
                >
              </span>
            </li>
          </ul>
        </aside>
      </DeskPanel>

      <GhostSchedulerEditor />
    </GhostSchedulerRoot>
    <div ref="portalHost" class="ghost-themed-scope" />
  </div>
</template>

<style>
.desk {
  /* The hour-label column, which the scheduler recipe also reads. */
  --ghost-scheduler-gutter: 5rem;

  container-type: inline-size;
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  grid-template-columns: minmax(0, 1fr);
}

.desk__heading {
  color: var(--ghost-text-default, CanvasText);
  font-size: var(--ghost-control-size-md-font, 1rem);
  margin: 0;
}

/* The root is a grid of its children: the zone text, then what the page adds. */
.desk .desk__scheduler {
  gap: var(--ghost-space-gap-sm, 0.5rem) var(--ghost-space-gap-lg, 1.5rem);
}

@container (inline-size >= 44rem) {
  .desk .desk__scheduler {
    grid-template-columns: minmax(0, 1fr) 15rem;
  }

  .desk__views,
  .desk__scheduler > [data-part='time-zone'] {
    grid-column: 1 / -1;
  }
}

.desk__views {
  justify-self: start;
}

.desk__panel,
.desk__item {
  align-content: start;
  display: grid;
  gap: var(--ghost-space-gap-xs, 0.25rem);
}

.desk__panel {
  gap: var(--ghost-space-gap-sm, 0.5rem);
}

.desk__list {
  display: grid;
  gap: var(--ghost-space-gap-md, 1rem);
  list-style: none;
  margin: 0;
  padding: 0;
}

.desk__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs, 0.25rem);
}

.desk__note,
.desk__seats {
  color: var(--ghost-text-muted, GrayText);
  margin: 0;
}

.desk__seats {
  font-weight: var(--ghost-type-weight-regular, 400);
}

.desk [data-unconfirmed] > [data-part='event'] {
  border-style: dashed;
}
</style>
