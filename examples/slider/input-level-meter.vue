<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import { GhostButton, GhostSlider } from '@ghostvue/themes'

type SignalStatus = 'quiet' | 'signal'

interface Reading {
  level: number
  status: SignalStatus
}

/** One sample every 50 ms: 20 samples per second. */
const SAMPLE_INTERVAL_MS = 50
/** Largest fluctuation the test source adds around the slider level. */
const FLUCTUATION = 6
/*
 * Hysteresis: a quiet input must reach 30 to count as a signal, and a signal
 * must drop below 15 to count as quiet again. The gap is wider than the
 * source's ±6 fluctuation, so an input that stays near one level never flips
 * the status (or the polite announcement) back and forth.
 */
const SIGNAL_ON = 30
const SIGNAL_OFF = 15

const statusText: Record<SignalStatus, string> = {
  quiet: 'Quiet',
  signal: 'Signal detected',
}

function nextStatus(previous: SignalStatus, level: number): SignalStatus {
  if (previous === 'quiet') return level >= SIGNAL_ON ? 'signal' : 'quiet'
  return level < SIGNAL_OFF ? 'quiet' : 'signal'
}

/*
 * Seeded fluctuation (mulberry32) instead of Math.random, so every run, test,
 * and screenshot sees the same sequence of samples for the same inputs.
 */
function seededFluctuation(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return (unit * 2 - 1) * FLUCTUATION
  }
}

/*
 * The app supplies the samples. Here a test source turns the slider level
 * into a sample stream; a real app would forward readings from its own audio
 * pipeline through the same subscribe/unsubscribe shape. Subscribing emits
 * the current level at once, so a view that comes back on screen does not
 * wait a sample period for its first reading.
 */
function createTestSignal(level: () => number, seed: number) {
  const fluctuate = seededFluctuation(seed)
  return {
    subscribe(listener: (sample: number) => void): () => void {
      const emit = () => {
        const sample = Math.round(level() + fluctuate())
        listener(Math.min(100, Math.max(0, sample)))
      }
      emit()
      const timer = setInterval(emit, SAMPLE_INTERVAL_MS)
      return () => {
        clearInterval(timer)
      }
    },
  }
}

const sourceLevel = ref(64)
const source = createTestSignal(() => sourceLevel.value, 0x5eed)

/*
 * The first paint comes from the slider default, not from a sample, so the
 * server render and the hydrated client agree on the level and status.
 */
const initialStatus: SignalStatus =
  sourceLevel.value >= SIGNAL_ON ? 'signal' : 'quiet'
const reading = shallowRef<Reading>({
  level: sourceLevel.value,
  status: initialStatus,
})
const paused = ref(false)
const meter = ref<HTMLElement | null>(null)

/*
 * The live input and its status keep updating while the view is paused, so
 * Resume can show the current input at once. They are plain variables: only
 * `reading` drives the template, at most once per animation frame.
 */
let liveLevel = reading.value.level
let liveStatus = reading.value.status
let frame: number | undefined
let unsubscribe: (() => void) | undefined
let pageVisible = true
let onScreen = true
let reducedMotion = false
let releaseListeners: (() => void) | undefined

const readingText = computed(() => {
  const status = statusText[reading.value.status]
  return paused.value ? `Paused: ${status}` : status
})
const valueText = computed(() => {
  const status = statusText[reading.value.status].toLowerCase()
  const level = `${String(reading.value.level)}%`
  return paused.value ? `${level}, ${status}, paused` : `${level}, ${status}`
})

/*
 * Reduced motion, or `--ghost-motion-intensity: 0` on any ancestor, keeps
 * the bar still: it moves only when the status changes. Intensity is read
 * from the meter's computed style so a subtree setting applies here too.
 */
function keepsStill(): boolean {
  if (reducedMotion) return true
  if (!meter.value) return false
  const intensity = Number.parseFloat(
    getComputedStyle(meter.value).getPropertyValue('--ghost-motion-intensity'),
  )
  return intensity === 0
}

function paint(): void {
  frame = undefined
  reading.value = { level: liveLevel, status: liveStatus }
}

function cancelPaint(): void {
  if (frame === undefined) return
  cancelAnimationFrame(frame)
  frame = undefined
}

function onSample(level: number): void {
  const status = nextStatus(liveStatus, level)
  const changed = status !== liveStatus
  liveLevel = level
  liveStatus = status
  if (paused.value) return
  if (!changed && keepsStill()) return
  // Coalesce samples: several can arrive between frames, one paint wins.
  frame ??= requestAnimationFrame(paint)
}

/*
 * Offscreen or in a hidden tab nobody can read the meter, so the sample
 * subscription and any pending paint are released and restored on return.
 * This is separate from `paused`, which only the user changes.
 */
function syncSubscription(): void {
  const active = pageVisible && onScreen
  if (active && !unsubscribe) {
    unsubscribe = source.subscribe(onSample)
  } else if (!active && unsubscribe) {
    unsubscribe()
    unsubscribe = undefined
    cancelPaint()
  }
}

function togglePause(): void {
  if (paused.value) {
    paused.value = false
    // Show the current input immediately rather than on the next sample.
    cancelPaint()
    paint()
  } else {
    // Drop a paint that is already queued so the held reading is the one
    // on screen when Pause was pressed.
    cancelPaint()
    paused.value = true
  }
}

// Browser APIs are read only after mount, so server markup never depends on
// them and hydration starts from the same reading.
onMounted(() => {
  const cleanups: (() => void)[] = []

  const onVisibility = () => {
    pageVisible = document.visibilityState !== 'hidden'
    syncSubscription()
  }
  pageVisible = document.visibilityState !== 'hidden'
  document.addEventListener('visibilitychange', onVisibility)
  cleanups.push(() => {
    document.removeEventListener('visibilitychange', onVisibility)
  })

  if (typeof window.matchMedia === 'function') {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => {
      reducedMotion = query.matches
    }
    reducedMotion = query.matches
    query.addEventListener('change', onMotion)
    cleanups.push(() => {
      query.removeEventListener('change', onMotion)
    })
  }

  if (typeof IntersectionObserver === 'function' && meter.value) {
    // Wait for the first intersection report before sampling.
    onScreen = false
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.at(-1)
      if (!entry) return
      onScreen = entry.isIntersecting
      syncSubscription()
    })
    observer.observe(meter.value)
    cleanups.push(() => {
      observer.disconnect()
    })
  }

  releaseListeners = () => {
    for (const cleanup of cleanups) cleanup()
  }
  syncSubscription()
})

onBeforeUnmount(() => {
  releaseListeners?.()
  unsubscribe?.()
  unsubscribe = undefined
  cancelPaint()
})
</script>

<template>
  <section class="level-check" aria-labelledby="level-check-title">
    <div class="level-check__header">
      <h2 id="level-check-title" class="level-check__title">Input check</h2>
      <p class="level-check__lead">
        A seeded test signal sends 20 samples a second. Move the slider to
        change it.
      </p>
    </div>

    <div class="level-check__reading">
      <div class="level-check__row">
        <span id="level-check-meter-label" class="level-check__label">
          Input level
        </span>
        <span class="level-check__value" aria-hidden="true">
          {{ reading.level }}%
        </span>
      </div>
      <!--
        role="meter": this is a live measurement, not task progress, so
        GhostProgress (a progressbar) does not fit. aria-valuetext carries
        the status, so the reading makes sense without the bar.
      -->
      <div
        ref="meter"
        class="level-check__meter"
        role="meter"
        aria-labelledby="level-check-meter-label"
        aria-describedby="level-check-status"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="reading.level"
        :aria-valuetext="valueText"
        :data-status="reading.status"
        :data-paused="paused ? '' : undefined"
      >
        <div
          class="level-check__fill"
          :style="{ transform: `scaleX(${String(reading.level / 100)})` }"
        />
      </div>
      <!--
        Polite status: hysteresis keeps it to real changes, so it is not
        announced on every sample.
      -->
      <p
        id="level-check-status"
        class="level-check__status"
        role="status"
        :data-status="reading.status"
        :data-paused="paused ? '' : undefined"
      >
        {{ readingText }}
      </p>
    </div>

    <div class="level-check__controls">
      <div class="level-check__row">
        <span id="level-check-source-label" class="level-check__label">
          Test signal level
        </span>
        <span class="level-check__value">{{ sourceLevel }}%</span>
      </div>
      <GhostSlider
        v-model="sourceLevel"
        :min="0"
        :max="100"
        :step="1"
        aria-labelledby="level-check-source-label"
        :value-text="`${String(sourceLevel)} percent`"
        :style="{ inlineSize: '100%' }"
      />
      <!--
        One button whose name says the next action. Focus stays on it when
        the name changes, so Enter or Space toggles back from the same place.
      -->
      <GhostButton
        class="level-check__toggle"
        variant="outline"
        tone="neutral"
        @click="togglePause"
      >
        {{ paused ? 'Resume' : 'Pause' }}
      </GhostButton>
    </div>
  </section>
</template>

<style scoped>
.level-check {
  display: grid;
  gap: var(--ghost-space-stack-lg);
  max-inline-size: 30rem;
}

.level-check__header,
.level-check__reading,
.level-check__controls {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.level-check__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.level-check__lead {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.level-check__row {
  align-items: baseline;
  display: flex;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.level-check__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.level-check__value {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
  line-height: var(--ghost-type-line-snug);
}

.level-check__meter {
  background-color: var(--ghost-border-default);
  block-size: var(--ghost-track-thickness-lg);
  border-radius: var(--ghost-radius-pill);
  overflow: hidden;
}

/*
 * The fill scales instead of resizing, so each sample is a compositor-only
 * change with no layout. Its transition uses the shared fast duration and
 * standard easing; both follow --ghost-motion-intensity on any ancestor.
 */
.level-check__fill {
  background-color: var(--ghost-text-muted);
  block-size: 100%;
  transform-origin: var(--level-check-start, left) center;
  transition: transform var(--ghost-motion-duration-fast)
    var(--ghost-motion-easing-standard);
}

/* The nearest `dir` around the meter decides where the fill starts. */
:global([dir='ltr' i]) {
  --level-check-start: left;
}

:global([dir='rtl' i]) {
  --level-check-start: right;
}

.level-check__meter[data-status='signal'] .level-check__fill {
  background-color: var(--ghost-status-success-fg);
}

.level-check__meter[data-paused] .level-check__fill {
  background-color: var(--ghost-border-strong);
}

.level-check__status {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.level-check__status[data-status='signal']:not([data-paused]) {
  color: var(--ghost-text-success);
}

.level-check :deep(.level-check__toggle) {
  justify-self: start;
  min-inline-size: 6.5rem;
}

/* Under reduced motion the bar jumps to a new status; it never travels. */
@media (prefers-reduced-motion: reduce) {
  .level-check__fill {
    transition: none;
  }
}

@media (forced-colors: active) {
  .level-check__meter {
    background-color: Canvas;
    border: 1px solid CanvasText;
  }

  .level-check__fill,
  .level-check__meter[data-status='signal'] .level-check__fill,
  .level-check__meter[data-paused] .level-check__fill {
    background-color: Highlight;
  }
}
</style>
