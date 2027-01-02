<script setup lang="ts" generic="TEvent extends SchedulerEvent">
import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useConfigLocale, useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostSchedulerEmits,
  GhostSchedulerRootProps,
  GhostSchedulerRootSlots,
  SchedulerExposed,
} from './ghost-scheduler'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { provideSchedulerContext, schedulerFeatures } from './scheduler-context'
import { instantMs, isEnglishLocale, isValidTimeZone } from './scheduler-model'
import { OffsetText } from './scheduler-offset-text'
import { useGhostId } from './use-ghost-id'
import { useSchedulerController } from './use-scheduler-controller'
import { errorText } from './use-scheduler-view'

/*
 * The root of a scheduler that an application arranges itself (docs/components/
 * scheduler-spec.md#scheduler-0-12-parts), and of GhostScheduler. It holds the
 * events and what every view and editor share, and renders the zone text and
 * the status. One view and an editor go inside, and so can anything else of
 * the application.
 *
 * `class` and `style` go to the root; every other fallthrough attribute,
 * including the required `aria-label` or `aria-labelledby`, goes to the
 * current view's scroll surface.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostSchedulerRootProps<TEvent> &
      /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    resources: undefined,
    eventResource: undefined,
    reassignable: false,
    countsAsOverlap: undefined,
    eventAttrs: undefined,
    requestReschedule: undefined,
    checkReschedule: undefined,
    resizable: false,
    selectedEvents: undefined,
    defaultSelectedEvents: undefined,
    selectionMode: 'single',
    selectedInterval: undefined,
    shadedIntervals: () => [],
    allDayEvents: () => [],
    startCreate: undefined,
    snapMinutes: 15,
    now: undefined,
    locale: undefined,
    parseTime: undefined,
    formatTime: undefined,
    headingLevel: 3,
    portalTo: undefined,
    messages: undefined,
    features: () => [],
  },
)

const configMessages = useConfigMessages('scheduler', () => props.messages)

const emit = defineEmits<GhostSchedulerEmits>()

defineSlots<GhostSchedulerRootSlots>()

const attrs = useAttrs()
const resolvedLocale = useConfigLocale(props)
const baseId = useGhostId('ghost-scheduler')
const root = useTemplateRef<HTMLElement>('root')

/* Runs a development warning once per key for this scheduler. */
const warned = new Set<string>()
function warnOnce(key: string, report: () => void): void {
  if (warned.has(key)) return
  warned.add(key)
  report()
}

const scheduler = useSchedulerController<TEvent>({
  props,
  locale: () => resolvedLocale.value,
  messages: () => configMessages.value,
  root,
  onOverlapProblem:
    process.env.NODE_ENV === 'production'
      ? undefined
      : (problem) => {
          if ('error' in problem) {
            logGhostCode('GHOST107', { error: errorText(problem.error) })
            return
          }
          warnOnce('overlap-answer', () => {
            const { answer } = problem
            logGhostCode('GHOST108', {
              answer:
                answer instanceof Promise
                  ? 'a promise'
                  : `a value of type ${typeof answer}`,
            })
          })
        },
  onEmptyRefusal:
    process.env.NODE_ENV === 'production'
      ? undefined
      : () => {
          warnOnce('refusal', () => {
            logGhostCode('GHOST324')
          })
        },
  onUpdateSelected: (next) => {
    emit('update:selectedEvents', next)
  },
})

const text = scheduler.messages
const format = scheduler.format

// ---- Attributes ------------------------------------------------------------------

/*
 * The name of the view, for stylesheets. GhostScheduler knows it and passes it
 * on. Otherwise the part inside decides, and a server has written the root by
 * then, so it is added after the first render.
 */
const mounted = shallowRef(false)
onMounted(() => {
  mounted.value = true
})
const rootAttrs = computed(() => ({
  class: attrs.class,
  style: attrs.style,
  'data-view':
    attrs['data-view'] ??
    (mounted.value ? scheduler.view.value?.name : undefined),
}))

const surfaceAttrs = computed(() =>
  Object.fromEntries(
    Object.entries(attrs).filter(
      ([name]) => !['class', 'style', 'data-view'].includes(name),
    ),
  ),
)

const idOf = (part: string) => `${baseId.value}-${part}`

// ---- Zone description ----------------------------------------------------------------

const zoneLabel = computed(() =>
  text.value.timeZoneLabel(format.value, scheduler.timeZone.value),
)

/*
 * In time order, so the view does not matter here: the label, the clock
 * changes, the selected interval and the current time.
 */
const zoneTexts = computed(() => {
  const selected = scheduler.selectedInterval.value
  const { now } = props
  return [
    zoneLabel.value,
    ...scheduler.schedule.value.layout.clockChanges.map((change) =>
      text.value.clockChange(change, format.value),
    ),
    selected &&
      text.value.selectedInterval(
        selected,
        format.value,
        scheduler.resourceById(selected.resourceId),
      ),
    now && scheduler.inRange(now)
      ? text.value.currentTime(now, format.value)
      : undefined,
  ].filter((line) => line !== undefined)
})

// ---- Parts and features ------------------------------------------------------------------

const reads = { editing: false }
const context = provideSchedulerContext<TEvent>({
  ...scheduler,
  baseId,
  idOf,
  surfaceAttrs,
  zoneLabel,
  warnOnce,
  reads,
})
schedulerFeatures.use(props.features, context)

// ---- Development diagnostics ----------------------------------------------------------

if (process.env.NODE_ENV !== 'production') {
  // `editing` is for an editor: without one, Reschedule would do nothing.
  watch(scheduler.editing, (id) => {
    void nextTick(() => {
      if (id === null || scheduler.hasEditor() || reads.editing) return
      warnOnce('editor', () => {
        logGhostCode('GHOST321')
      })
    })
  })
  watch(
    [
      () => scheduler.schedule.value.layout.problems,
      () => props.events,
      () => props.requestReschedule,
    ],
    ([problems, events, requestReschedule]) => {
      for (const id of problems.duplicateIds) {
        warnOnce(`duplicate:${id}`, () => {
          logGhostCode('GHOST098', { id })
        })
      }
      for (const id of problems.invertedIds) {
        warnOnce(`inverted:${id}`, () => {
          logGhostCode('GHOST099', { id })
        })
      }
      if (!requestReschedule) {
        for (const event of events) {
          if (event.editable === true) {
            warnOnce(`editable:${event.id}`, () => {
              logGhostCode('GHOST102', { id: event.id })
            })
          }
        }
      }
    },
    { immediate: true },
  )
  watch(
    () => scheduler.schedule.value.unknown,
    ([id]) => {
      if (id === undefined) return
      warnOnce('resource', () => {
        logGhostCode('GHOST285', { id })
      })
    },
    { immediate: true },
  )
  watch(
    () => props.allDayEvents.filter(({ start, end }) => end.compare(start) < 0),
    (inverted) => {
      for (const { id } of inverted) {
        warnOnce(`all-day:${id}`, () => {
          logGhostCode('GHOST287', { id })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.resources !== undefined && !props.eventResource,
    (ignored) => {
      if (!ignored) return
      warnOnce('resources', () => {
        logGhostCode('GHOST286')
      })
    },
    { immediate: true },
  )
  watch(
    () => props.range,
    (range) => {
      if (!(instantMs(range.end) > instantMs(range.start))) {
        warnOnce(
          `range:${range.start.toString()}:${range.end.toString()}`,
          () => {
            logGhostCode('GHOST100', {
              start: range.start.toString(),
              end: range.end.toString(),
            })
          },
        )
      }
    },
    { immediate: true },
  )
  watch(
    () =>
      props.shadedIntervals.filter(
        ({ start, end }) => !(instantMs(end) > instantMs(start)),
      ),
    (unusable) => {
      for (const { label, start, end } of unusable) {
        const at = { start: start.toString(), end: end.toString() }
        warnOnce(`shaded:${label}:${at.start}:${at.end}`, () => {
          logGhostCode('GHOST111', { label, ...at })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.timeZone,
    (timeZone) => {
      if (!isValidTimeZone(timeZone)) {
        warnOnce(`zone:${timeZone}`, () => {
          logGhostCode('GHOST101', { timeZone })
        })
      }
    },
    { immediate: true },
  )
  watch(
    () =>
      [
        props.parseTime !== undefined,
        props.formatTime !== undefined,
        resolvedLocale.value,
      ] as const,
    ([hasParse, hasFormat, locale]) => {
      if (hasParse !== hasFormat) {
        warnOnce('pairing', () => {
          logGhostCode('GHOST103', {
            supplied: hasParse ? 'parseTime' : 'formatTime',
            missing: hasParse ? 'formatTime' : 'parseTime',
          })
        })
      } else if (!hasParse && !isEnglishLocale(locale)) {
        warnOnce(`locale:${locale}`, () => {
          logGhostCode('GHOST104', { locale })
        })
      }
    },
    { immediate: true },
  )
}

defineExpose<SchedulerExposed>({
  focusEvent: scheduler.focusEvent,
  openReschedule: scheduler.openReschedule,
  scrollToTime: scheduler.scrollToTime,
  announce: scheduler.announce,
  request: scheduler.request,
})
</script>

<template>
  <div ref="root" v-bind="rootAttrs" data-part="root" data-ghost-scheduler>
    <div :id="idOf('zone')" data-part="time-zone">
      <template v-for="(line, index) in zoneTexts" :key="index"
        >{{ index > 0 ? ' ' : '' }}<span><OffsetText :text="line" /></span
      ></template>
    </div>
    <slot />
    <GhostVisuallyHidden role="status" aria-live="polite" data-part="status">{{
      scheduler.status.value
    }}</GhostVisuallyHidden>
  </div>
</template>
