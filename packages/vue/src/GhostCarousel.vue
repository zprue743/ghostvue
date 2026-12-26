<script setup lang="ts" generic="T extends GhostCarouselSlide">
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
import type {
  GhostCarouselEmits,
  GhostCarouselExposed,
  GhostCarouselMessages,
  GhostCarouselProps,
  GhostCarouselSlide,
  GhostCarouselSlots,
} from './ghost-carousel'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { isInSlide, useCarouselAutoplay } from './use-carousel-autoplay'
import { useCarouselScroll } from './use-carousel-scroll'
import { useControllableState } from './use-controllable-state'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * In the template, the slides have `tabindex="-1"` for automated checks: they ask
 * for something focusable in a scroll container, and here the buttons outside it
 * are what scrolls it. A click then focuses the slide, which is no use of what is
 * in it.
 */
const props = withDefaults(
  defineProps<
    GhostCarouselProps<T> & /* @vue-ignore */ GhostHostAttributes<'section'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    loop: false,
    autoplay: false,
    messages: () => ({}),
  },
)

const emit = defineEmits<GhostCarouselEmits>()

defineSlots<GhostCarouselSlots<T>>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const viewport = useTemplateRef<HTMLElement>('viewport')
const playButton = useTemplateRef<HTMLElement>('playButton')
const nextButton = useTemplateRef<HTMLElement>('nextButton')

const configMessages = useConfigMessages('carousel', () => props.messages)

const texts = computed((): GhostCarouselMessages => ({
  previous: 'Previous slide',
  next: 'Next slide',
  pause: 'Pause slides',
  play: 'Play slides',
  position: (index, count, label) =>
    `${String(index)} of ${String(count)}: ${label}`,
  carousel: 'carousel',
  slide: 'slide',
  ...configMessages.value,
}))

const model = useControllableState<string | undefined>({
  prop: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  onChange: (value) => {
    if (value !== undefined) emit('update:modelValue', value)
  },
})

/** The first slide wins when two have the same value. */
const slides = computed(() => {
  const seen = new Set<string>()
  return props.slides.filter(({ value }) => seen.size !== seen.add(value).size)
})
const count = computed(() => slides.value.length)

const indexOf = (value: string | undefined): number =>
  slides.value.findIndex((slide) => slide.value === value)

interface Current {
  readonly value: string
  readonly index: number
}

/**
 * The slide to show. The model wins when it names a slide. Otherwise the current
 * slide stays, and when it was removed, the one that took its place is next.
 */
function findCurrent(
  previous: Current | undefined,
  preferPrevious: boolean,
): Current | undefined {
  const candidates = [indexOf(model.value), indexOf(previous?.value)]
  if (preferPrevious) candidates.reverse()
  const index =
    candidates.find((candidate) => candidate >= 0) ??
    Math.min(previous?.index ?? 0, count.value - 1)
  const slide = slides.value[index]
  return slide && { value: slide.value, index }
}

const current = shallowRef(findCurrent(undefined, false))
const index = computed(() => current.value?.index ?? 0)

/** The slide that the user asked for, until it is current. */
let requested: string | undefined
const announcement = shallowRef('')

/** Sets the model. The slide follows when the parent agrees. */
function move(value: string): void {
  if (model.value === value) {
    // The model still has a slide that was removed and has come back.
    emit('update:modelValue', value)
    update(false)
  } else {
    model.value = value
  }
  // A parent that ignores the change gets the old slide back.
  void nextTick(() => {
    align(true)
  })
}

function select(value: string): void {
  player.stop()
  if (value === current.value?.value || indexOf(value) < 0) return
  requested = value
  move(value)
}

const canPrevious = computed(() => props.loop || index.value > 0)
const canNext = computed(() => props.loop || index.value < count.value - 1)

/** The slide `offset` away, around the ends. */
function getValueAt(offset: number): string | undefined {
  return slides.value[(index.value + offset + count.value) % count.value]?.value
}

function previous(): void {
  const value = canPrevious.value ? getValueAt(-1) : undefined
  if (value === undefined) player.stop()
  else select(value)
}

function next(): void {
  const value = canNext.value ? getValueAt(1) : undefined
  if (value === undefined) player.stop()
  else select(value)
}

/** Milliseconds per slide. 0 without autoplay or without a second slide. */
const duration = computed(() =>
  count.value > 1 && props.autoplay && props.autoplay > 0 ? props.autoplay : 0,
)

const player = useCarouselAutoplay({
  root,
  playButton,
  viewport,
  duration: () => duration.value,
  current: () => current.value?.value,
  isAtEnd: () => !canNext.value,
  advance: () => {
    const value = getValueAt(1)
    if (value !== undefined) move(value)
  },
  restart: () => {
    const first = slides.value[0]
    if (first) move(first.value)
  },
})
const { isPlaying, toggle } = player

const { align } = useCarouselScroll({
  viewport,
  index: () => index.value,
  // Also when the swipe comes back to the same slide.
  onScrollStart: () => {
    player.stop()
  },
  onSettle: (settled) => {
    const slide = slides.value[settled]
    if (slide && settled !== index.value) select(slide.value)
  },
})

function update(preferPrevious: boolean): void {
  const before = current.value
  const after = findCurrent(before, preferPrevious)
  const isOther = after?.value !== before?.value
  if (!isOther && after?.index === before?.index) return
  current.value = after
  // Only a move to another slide is worth an animation, not a new order.
  const isMove = isOther && indexOf(before?.value) >= 0
  const hadFocus = isOther && isInSlide(viewport.value, document.activeElement)

  if (isOther) {
    // Without a request, what it said is no longer true.
    announcement.value =
      after && after.value === requested ? getPosition(after.index) : ''
    requested = undefined
  }
  void nextTick(() => {
    align(isMove)
    const active = document.activeElement
    if (
      hadFocus &&
      (!active || active === document.body || viewport.value?.contains(active))
    ) {
      ;(nextButton.value ?? root.value)?.focus({ preventScroll: true })
    }
  })
}

// Before the DOM changes, so that focus in a slide that goes is still there.
watch(
  [() => slides.value.map(({ value }) => value), model] as const,
  (_new, [, oldModel]) => {
    update(props.modelValue === undefined && model.value === oldModel)
  },
)

function getPosition(at: number): string {
  return texts.value.position(
    at + 1,
    count.value,
    slides.value[at]?.label ?? '',
  )
}

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => {
      const seen = new Set<string>()
      return props.slides.find(
        ({ value }) => seen.size === seen.add(value).size,
      )?.value
    },
    (value) => {
      if (value !== undefined) logGhostCode('GHOST219', { value })
    },
    { immediate: true },
  )
  watch(
    () => props.autoplay,
    (duration) => {
      if (duration !== false && !(duration >= 5000)) {
        logGhostCode('GHOST220', { autoplay: String(duration) })
      }
    },
    { immediate: true },
  )
  onMounted(() => {
    watch(
      () => count.value > 0,
      (hasSlides) => {
        if (hasSlides && !attrs['aria-label'] && !attrs['aria-labelledby']) {
          logGhostCode('GHOST221')
        }
      },
      { immediate: true, flush: 'post' },
    )
  })
}

defineExpose<GhostCarouselExposed>({
  get element() {
    return root.value ?? null
  },
  previous,
  next,
})
</script>

<template>
  <section
    v-if="count > 0"
    ref="root"
    class="ghost-carousel"
    data-part="root"
    tabindex="-1"
    :aria-roledescription="texts.carousel"
    :data-playing="isPlaying ? '' : undefined"
    :style="{ minInlineSize: 0 }"
    v-on="player.rootListeners"
  >
    <div v-if="count > 1" class="ghost-carousel-controls" data-part="controls">
      <button
        v-if="duration > 0"
        ref="playButton"
        type="button"
        class="ghost-carousel-play"
        data-part="play"
        :aria-label="isPlaying ? texts.pause : texts.play"
        @click="toggle"
      >
        <span class="ghost-carousel-icon" aria-hidden="true">{{
          isPlaying ? '❚❚' : '▶'
        }}</span>
      </button>
      <slot
        name="controls"
        :index="index"
        :count="count"
        :can-previous="canPrevious"
        :can-next="canNext"
        :previous="previous"
        :next="next"
        :select="select"
      >
        <button
          type="button"
          class="ghost-carousel-previous"
          data-part="previous"
          :aria-label="texts.previous"
          :aria-disabled="!canPrevious || undefined"
          @click="previous"
        >
          <span class="ghost-carousel-icon" aria-hidden="true">‹</span>
        </button>
        <button
          ref="nextButton"
          type="button"
          class="ghost-carousel-next"
          data-part="next"
          :aria-label="texts.next"
          :aria-disabled="!canNext || undefined"
          @click="next"
        >
          <span class="ghost-carousel-icon" aria-hidden="true">›</span>
        </button>
        <span
          class="ghost-carousel-position"
          data-part="position"
          aria-hidden="true"
          >{{ index + 1 }} / {{ count }}</span
        >
      </slot>
    </div>
    <div
      ref="viewport"
      class="ghost-carousel-viewport"
      data-part="viewport"
      tabindex="-1"
      :style="{
        display: 'flex',
        overflowX: 'auto',
        overflowY: 'hidden',
        overscrollBehaviorX: 'contain',
        scrollSnapType: 'x mandatory',
        scrollbarWidth: 'none',
      }"
    >
      <div
        v-for="(slide, at) in slides"
        :key="slide.value"
        class="ghost-carousel-slide"
        data-part="slide"
        role="group"
        tabindex="-1"
        :aria-roledescription="texts.slide"
        :aria-label="getPosition(at)"
        :data-current="at === index ? '' : undefined"
        :inert="at !== index || undefined"
        :style="{
          flex: '0 0 100%',
          minInlineSize: 0,
          scrollSnapAlign: 'start',
          scrollSnapStop: 'always',
        }"
      >
        <slot name="slide" :slide="slide" :index="at" :current="at === index" />
      </div>
    </div>
    <span
      class="ghost-carousel-status"
      data-part="status"
      role="status"
      :style="visuallyHiddenStyle"
      >{{ announcement }}</span
    >
  </section>
</template>
