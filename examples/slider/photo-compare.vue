<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'

import { useGhostSlider } from '@ghostvue/vue'

/*
 * Two controls built on the same composable. The warmth slider keeps every
 * binding useGhostSlider returns, so it behaves like GhostSlider. The photo
 * comparison keeps the root, the thumb's role, ARIA, tabindex, keyboard
 * stepping and position, and replaces pointer input: the whole photo is the
 * drag surface, and the edited layer's clip stands in for the range fill.
 */

const warmth = ref(40)
const revealed = ref(50)

const warmthRoot = useTemplateRef<HTMLElement>('warmthRoot')
const compareRoot = useTemplateRef<HTMLElement>('compareRoot')
const warmthLabelId = useId()
const compareLabelId = useId()

const {
  rootProps: warmthRootProps,
  trackProps: warmthTrackProps,
  rangeProps: warmthRangeProps,
  thumbProps: warmthThumbProps,
  inputProps: warmthInputProps,
} = useGhostSlider({
  modelValue: warmth,
  min: 0,
  max: 100,
  step: 5,
  name: 'warmth',
  ariaLabelledby: warmthLabelId,
  valueText: () => `${String(warmth.value)} percent`,
  root: warmthRoot,
  onChange: (next) => {
    // A single-thumb slider always reports a number; the tuple branch is
    // for range mode, which this control never enables.
    if (typeof next === 'number') warmth.value = next
  },
})

const {
  rootProps: compareRootProps,
  thumbProps: compareThumbProps,
  dir,
  setThumbValue,
  focusThumb,
} = useGhostSlider({
  modelValue: revealed,
  min: 0,
  max: 100,
  step: 1,
  ariaLabelledby: compareLabelId,
  valueText: () => `${String(revealed.value)} percent edited`,
  root: compareRoot,
  onChange: (next) => {
    if (typeof next === 'number') revealed.value = next
  },
})

/*
 * The thumb's own pointerdown starts a drag that needs a `track` part and
 * blocks touch scrolling. The frame below handles pointer input for the whole
 * photo instead, so that listener is left out. Everything else is kept.
 */
const compareThumbs = computed(() =>
  compareThumbProps.value.map((thumb) => {
    const kept: Partial<typeof thumb> = { ...thumb }
    delete kept.onPointerdown
    return kept
  }),
)

/*
 * The edited photo sits on the inline-start side, so its clip and the divider
 * follow the document direction just as the thumb's inline-start position
 * does.
 */
const editedClip = computed(() => {
  const hidden = `${String(100 - revealed.value)}%`
  return dir.value === 'rtl'
    ? `inset(0 0 0 ${hidden})`
    : `inset(0 ${hidden} 0 0)`
})

/** The warm cast the warmth slider adds to the edited photo only. */
const warmthOpacity = computed(() => warmth.value / 250)

interface PhotoPalette {
  sky: string
  sun: string
  ridge: string
  hill: string
  water: string
  shore: string
}

const original: PhotoPalette = {
  sky: '#b9c1c6',
  sun: '#e4e0d2',
  ridge: '#8d9893',
  hill: '#6f7b74',
  water: '#a2adb1',
  shore: '#7d8580',
}

const edited: PhotoPalette = {
  sky: '#6fbcec',
  sun: '#ffd257',
  ridge: '#4f9474',
  hill: '#2c7449',
  water: '#2f87c0',
  shore: '#5d6b3a',
}

const layers = [
  { name: 'original', palette: original },
  { name: 'edited', palette: edited },
] as const

/** Sideways travel, in CSS pixels, before a touch counts as a drag. */
const TOUCH_SLOP = 6

interface Drag {
  pointerId: number
  startX: number
  startY: number
  active: boolean
}

let drag: Drag | null = null

function moveTo(clientX: number): void {
  const frame = compareRoot.value
  if (!frame) return
  const rect = frame.getBoundingClientRect()
  const fromStart = (clientX - rect.left) / Math.max(rect.width, 1)
  const ratio = dir.value === 'rtl' ? 1 - fromStart : fromStart
  // setThumbValue clamps and snaps to the step, like a keyboard move.
  setThumbValue(0, ratio * 100)
}

function onFramePointerDown(event: PointerEvent): void {
  if (!event.isPrimary || event.button !== 0) return
  const frame = event.currentTarget
  if (!(frame instanceof HTMLElement)) return
  /*
   * A mouse press drags at once. A touch or pen press waits: the frame's
   * `touch-action: pan-y` leaves vertical pans to the browser, which then
   * sends pointercancel, and the slop keeps the few moves before that from
   * nudging the divider.
   */
  const immediate = event.pointerType === 'mouse'
  drag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    active: immediate,
  }
  if (!immediate) return
  // Stops text selection; it also stops the press from focusing, so focus
  // moves to the thumb explicitly, as GhostSlider does.
  event.preventDefault()
  frame.setPointerCapture(event.pointerId)
  focusThumb(0)
  moveTo(event.clientX)
}

function onFramePointerMove(event: PointerEvent): void {
  if (drag?.pointerId !== event.pointerId) return
  if (!drag.active) {
    const dx = Math.abs(event.clientX - drag.startX)
    const dy = Math.abs(event.clientY - drag.startY)
    if (dx < TOUCH_SLOP || dx <= dy) return
    drag.active = true
    focusThumb(0)
  }
  moveTo(event.clientX)
}

function onFramePointerUp(event: PointerEvent): void {
  if (drag?.pointerId !== event.pointerId) return
  // A tap that never became a drag still moves the divider to that point.
  if (!drag.active) {
    focusThumb(0)
    moveTo(event.clientX)
  }
  drag = null
}

function onFramePointerCancel(event: PointerEvent): void {
  // The browser took the gesture, usually for vertical scrolling.
  if (drag?.pointerId === event.pointerId) drag = null
}
</script>

<template>
  <div class="photo-compare-frame">
    <div class="photo-compare">
      <figure class="photo-compare__figure">
        <div
          ref="compareRoot"
          v-bind="compareRootProps"
          class="photo-compare__frame"
          @pointerdown="onFramePointerDown"
          @pointermove="onFramePointerMove"
          @pointerup="onFramePointerUp"
          @pointercancel="onFramePointerCancel"
        >
          <svg
            v-for="{ name, palette } in layers"
            :key="name"
            class="photo-compare__photo"
            :style="name === 'edited' ? { clipPath: editedClip } : undefined"
            :data-layer="name"
            viewBox="0 0 480 270"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            focusable="false"
          >
            <rect width="480" height="270" :fill="palette.sky" />
            <circle cx="356" cy="74" r="30" :fill="palette.sun" />
            <path
              d="M0 170 L70 112 L128 150 L206 84 L284 146 L352 104 L430 150 L480 128 V270 H0 Z"
              :fill="palette.ridge"
            />
            <path
              d="M0 196 Q120 150 240 186 T480 176 V270 H0 Z"
              :fill="palette.hill"
            />
            <rect y="212" width="480" height="58" :fill="palette.water" />
            <path
              d="M0 212 Q160 202 300 212 T480 210 V218 H0 Z"
              :fill="palette.shore"
            />
            <rect
              v-if="name === 'edited'"
              width="480"
              height="270"
              fill="#ff8a3c"
              :opacity="warmthOpacity"
            />
          </svg>
          <span
            class="photo-compare__tag photo-compare__tag--edited"
            aria-hidden="true"
            >Edited</span
          >
          <span
            class="photo-compare__tag photo-compare__tag--original"
            aria-hidden="true"
            >Original</span
          >
          <div
            class="photo-compare__divider"
            :style="{ insetInlineStart: `${String(revealed)}%` }"
            aria-hidden="true"
          />
          <div
            v-for="(thumb, index) in compareThumbs"
            :key="index"
            v-bind="thumb"
            class="photo-compare__handle"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M9 6 L3 12 L9 18 M15 6 L21 12 L15 18" />
            </svg>
          </div>
        </div>
        <figcaption :id="compareLabelId" class="photo-compare__caption">
          Compare edited photo
        </figcaption>
      </figure>

      <div class="photo-compare__control">
        <div class="photo-compare__label-row">
          <span :id="warmthLabelId">Warmth</span>
          <span class="photo-compare__readout">{{ warmth }}%</span>
        </div>
        <div
          ref="warmthRoot"
          v-bind="warmthRootProps"
          class="photo-compare__slider"
        >
          <div class="photo-compare__rail">
            <div v-bind="warmthTrackProps" class="photo-compare__track" />
            <div v-bind="warmthRangeProps" class="photo-compare__fill" />
            <div
              v-for="(thumb, index) in warmthThumbProps"
              :key="index"
              v-bind="thumb"
              class="photo-compare__thumb"
            />
          </div>
          <input
            v-for="(input, index) in warmthInputProps"
            :key="index"
            v-bind="input"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.photo-compare-frame {
  container: photo-compare-frame / inline-size;
}

/*
 * Headless path ships no visuals; this is consumer CSS for the sample.
 * useGhostSlider positions the thumbs and the warmth fill inline; everything
 * else, including each root's box and positioning context, is set here.
 * Semantic tokens fall back to system colors so the copy works without a
 * theme. The photo is inline SVG and keeps its own colors in every mode.
 */
.photo-compare {
  display: grid;
  gap: 1rem;
  inline-size: min(100%, 36rem);
}

.photo-compare__figure {
  display: grid;
  gap: 0.5rem;
  margin: 0;
}

.photo-compare__frame {
  aspect-ratio: 16 / 9;
  border-radius: 0.5rem;
  cursor: ew-resize;
  position: relative;
  /*
   * The browser keeps vertical pans, so a visitor who starts a scroll on the
   * photo still scrolls the page; sideways moves reach the pointer handlers.
   */
  touch-action: pan-y;
  user-select: none;
}

/* Clip the photos, not the frame, so the handle's focus ring stays visible. */
.photo-compare__photo {
  block-size: 100%;
  border-radius: inherit;
  display: block;
  inline-size: 100%;
  inset: 0;
  position: absolute;
}

.photo-compare__tag {
  background: rgb(0 0 0 / 0.55);
  border-radius: 999px;
  color: #fff;
  font-size: 0.75rem;
  inset-block-start: 0.5rem;
  line-height: 1;
  padding: 0.25rem 0.5rem;
  pointer-events: none;
  position: absolute;
}

.photo-compare__tag--edited {
  inset-inline-start: 0.5rem;
}

.photo-compare__tag--original {
  inset-inline-end: 0.5rem;
}

.photo-compare__divider {
  background: #fff;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.35);
  inline-size: 2px;
  inset-block: 0;
  margin-inline-start: -1px;
  pointer-events: none;
  position: absolute;
}

.photo-compare__handle {
  align-items: center;
  background: #fff;
  block-size: 2.25rem;
  border-radius: 50%;
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.4);
  box-sizing: border-box;
  color: #1f2328;
  display: flex;
  inline-size: 2.25rem;
  justify-content: center;
}

.photo-compare__handle svg {
  block-size: 1.25rem;
  fill: none;
  inline-size: 1.25rem;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.photo-compare__handle:focus-visible,
.photo-compare__thumb:focus-visible {
  outline: 2px solid var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.photo-compare__caption,
.photo-compare__label-row {
  color: var(--ghost-text-default, CanvasText);
  font-size: 0.875rem;
}

.photo-compare__control {
  display: grid;
  gap: 0.5rem;
}

.photo-compare__label-row {
  display: flex;
  justify-content: space-between;
}

.photo-compare__readout {
  color: var(--ghost-text-muted, GrayText);
  font-variant-numeric: tabular-nums;
}

.photo-compare__slider {
  block-size: 1.5rem;
  position: relative;
}

.photo-compare__rail {
  background: var(--ghost-border-default, GrayText);
  block-size: 0.375rem;
  border-radius: 999px;
  inset-block-start: 50%;
  inset-inline: 0;
  position: absolute;
  transform: translateY(-50%);
}

/* The warmth slider keeps the composable's own pointer drag on the track. */
.photo-compare__track {
  inset: 0;
  position: absolute;
  touch-action: none;
}

.photo-compare__fill {
  background: var(--ghost-action-primary-bg, Highlight);
  border-radius: 999px;
  /* The fill paints over the track; let presses on it reach the track. */
  pointer-events: none;
}

.photo-compare__thumb {
  background: var(--ghost-elevation-3-bg, Canvas);
  block-size: 1.125rem;
  border: 2px solid var(--ghost-action-primary-bg, Highlight);
  border-radius: 50%;
  box-sizing: border-box;
  inline-size: 1.125rem;
  touch-action: none;
}

/* Photo beside its control once the preview has room for both. */
@container photo-compare-frame (min-width: 44rem) {
  .photo-compare {
    align-items: center;
    grid-template-columns: minmax(0, 1fr) 12rem;
    inline-size: min(100%, 44rem);
  }
}
</style>
