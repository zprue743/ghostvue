<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useTemplateRef,
} from 'vue'

import { GhostButton } from '@ghostvue/themes'
import { useGhostClipboard } from '@ghostvue/vue'

import CopyCodeIcon from './CopyCodeIcon.vue'
import DemoXrayLayer from './DemoXrayLayer.vue'
import {
  DEMO_COPY_STATUS_MS,
  DEMO_PREVIEW_MIN_WIDTH,
  DEMO_PREVIEW_PRESETS,
  type DemoPreviewWidth,
  describePreviewWidth,
  resolvePreviewWidth,
} from './demo-preview-controls'

/**
 * Presentational frame shared by every live docs demo: header (title, layer
 * badge, description, toolbar), optional controls, a preview-width band, a
 * block-layout canvas, and a collapsed source disclosure. It knows nothing
 * about the example registry; `GhostExample` adapts a registered id into
 * these props and slots.
 *
 * The `ghost-example*` class names are the stable hooks for
 * `docs-demo-compat.css` and the docs e2e suites, so they stay unchanged even
 * though the frame now lives in its own component.
 */
const props = defineProps<{
  /** Visible demo title; also names the toolbar and source region. */
  title: string
  /** `headless` shows a badge and opts the canvas into native-control resets. */
  layer?: 'headless' | 'themed' | undefined
  /** One-line summary under the title. */
  description?: string | undefined
  /**
   * Label at the start of the source strip, usually the example's file name
   * (`themed.vue`). Defaults to `vue`, the label a plain fence would show.
   */
  sourceLabel?: string | undefined
}>()

const slots = defineSlots<{
  /** The live demo. The example owns its own internal layout. */
  default?: () => unknown
  /** Extra toolbar actions rendered after the built-in actions. */
  actions?: () => unknown
  /** Optional demo controls rendered between the header and the canvas. */
  controls?: () => unknown
  /**
   * Highlighted source, revealed by the toolbar's Code disclosure. Its
   * `pre code` element is also what Copy reads, so it must hold the whole file
   * and nothing else.
   */
  source?: () => unknown
  /**
   * Optional note shown at the top of the open source panel, above the strip
   * that holds the file label and Copy. `readSource` returns the text that Copy
   * writes, so nothing in the note needs a second copy of the file.
   */
  'source-note'?: (scope: { readSource: () => string }) => unknown
}>()

const uid = useId()
const sourceRegionId = `ghost-example-source-${uid}`
const sourceToggleId = `ghost-example-source-toggle-${uid}`
const widthRegionId = `ghost-example-width-${uid}`
const widthToggleId = `ghost-example-width-toggle-${uid}`
const widthLegendId = `ghost-example-width-legend-${uid}`
const widthReportId = `ghost-example-width-report-${uid}`
const widthRadioName = `ghost-example-width-${uid}`

const sourceRegion = useTemplateRef<HTMLElement>('sourceRegion')
const widthRegion = useTemplateRef<HTMLElement>('widthRegion')
const preview = useTemplateRef<HTMLElement>('preview')
const stage = useTemplateRef<HTMLElement>('stage')

/*
 * Collapsed by default so the live demo leads and the code stays secondary.
 * The state lives on the frame, not the demo, and the region uses `v-show`,
 * so toggling never remounts or resets the preview and the highlighted markup
 * stays in the SSR output.
 */
const sourceOpen = ref(false)
const widthOpen = ref(false)

/**
 * Hiding a region that holds focus would drop focus to `<body>`. Collapsing
 * from the keyboard means focus is already on the toggle, but a pointer click
 * in Safari does not move focus to the button, so focus can still be inside
 * the region (on Copy in the source strip, for example). Send it to the
 * toggle that collapsed the region.
 */
function collapseKeepingFocus(
  region: HTMLElement | null,
  toggleId: string,
): void {
  if (region?.contains(document.activeElement)) {
    document.getElementById(toggleId)?.focus()
  }
}

function toggleSource(): void {
  if (sourceOpen.value) collapseKeepingFocus(sourceRegion.value, sourceToggleId)
  sourceOpen.value = !sourceOpen.value
}

function toggleWidth(): void {
  if (widthOpen.value) collapseKeepingFocus(widthRegion.value, widthToggleId)
  widthOpen.value = !widthOpen.value
}

/*
 * X-ray: fade the demo and outline its `[data-part]` structure. Off on first
 * render (and in SSR), so the overlay and its observers only exist for frames
 * a reader switches on. The demo stays mounted and interactive either way.
 */
const xrayOn = ref(false)

/*
 * Preview width. This narrows the demo canvas only: it is not viewport or
 * device emulation, so media queries still see the real window. Demos that
 * want to react query a container of their own instead. The setting
 * persists while the band is collapsed so collapsing never moves the demo.
 */
const requestedWidth = ref<DemoPreviewWidth>('auto')
/** Canvas content width; `undefined` until measured on the client. */
const availableWidth = ref<number>()
const appliedWidth = computed(() =>
  resolvePreviewWidth(requestedWidth.value, availableWidth.value),
)
const widthReport = computed(() =>
  describePreviewWidth(requestedWidth.value, availableWidth.value),
)
/*
 * The range tops out at the measured canvas so every stop is reachable. The
 * 1200 fallback only covers SSR and an unmeasured (hidden) frame; CSS `min()`
 * still caps whatever it requests.
 */
const rangeMax = computed(() =>
  Math.max(DEMO_PREVIEW_MIN_WIDTH, availableWidth.value ?? 1200),
)
const rangeValue = computed(() => appliedWidth.value ?? rangeMax.value)

function onRangeInput(event: Event): void {
  if (event.target instanceof HTMLInputElement) {
    requestedWidth.value = Number(event.target.value)
  }
}

let resizeObserver: ResizeObserver | undefined

function measureAvailableWidth(): void {
  const element = preview.value
  if (!element) return
  const style = getComputedStyle(element)
  const width = Math.floor(
    element.clientWidth -
      (Number.parseFloat(style.paddingInlineStart) || 0) -
      (Number.parseFloat(style.paddingInlineEnd) || 0),
  )
  // A frame inside a hidden ancestor (collapsed tab, `display: none`)
  // measures 0; treat that as unknown rather than reporting a 0px cap.
  availableWidth.value = width > 0 ? width : undefined
}

onMounted(() => {
  measureAvailableWidth()
  // Absent in old browsers and jsdom; the CSS cap still applies without it.
  if (typeof ResizeObserver === 'function' && preview.value) {
    resizeObserver = new ResizeObserver(measureAvailableWidth)
    resizeObserver.observe(preview.value)
  }
})

/*
 * Copy lives in the source strip, the same place as a plain fence's copy
 * control, so it only copies code the reader can see. Success and failure go
 * through one polite live region so they are announced without moving focus.
 * The button label stays constant so its name does not change under the
 * pointer. useGhostClipboard owns the state, the timer, the keyed
 * announcement and the latest-request rule (a permission prompt can hold
 * one write back, and an older write that settles late must not replace a
 * newer result); this frame adds its own select-the-source fallback.
 */
const {
  state: copyState,
  announcement: copyAnnouncement,
  liveRegionProps: copyLiveRegionProps,
  copy: copyText,
} = useGhostClipboard({
  copiedDuration: DEMO_COPY_STATUS_MS,
  messages: {
    copied: 'Copied',
    failed: 'Copy failed. The source is selected below; press Ctrl+C or ⌘C.',
  },
})

/**
 * The rendered code. Its text is the example file: Shiki only wraps it in
 * spans, and VitePress drops nothing but the trailing newline. Reading it here
 * means the page never downloads the source a second time, Copy works even
 * when the demo's own chunk did not load, and the text is ready inside the
 * click, which Safari requires for a clipboard write.
 */
function sourceCode(): HTMLElement | null {
  return (
    sourceRegion.value?.querySelector<HTMLElement>('pre code') ??
    sourceRegion.value
  )
}

/** The example file, with the trailing newline that VitePress drops. */
function readSource(): string {
  return `${sourceCode()?.textContent ?? ''}\n`
}

/**
 * Without a clipboard (insecure origin, denied permission, embedded frame),
 * select the source text so Ctrl/Cmd+C still works. Copy sits inside the
 * open source, so opening it is only a guard for a programmatic click.
 */
async function revealSourceForManualCopy(): Promise<void> {
  sourceOpen.value = true
  await nextTick()
  const target = sourceCode()
  const selection = window.getSelection()
  if (!target || !selection) return
  const range = document.createRange()
  range.selectNodeContents(target)
  selection.removeAllRanges()
  selection.addRange(range)
}

/*
 * The clipboard state only says the latest write failed, not which one this
 * is, so the frame keeps its own request counter: an older failure that
 * settles after a newer write must not reopen the source or replace the
 * reader's selection.
 */
let copyRequest = 0

function copySource(): void {
  const request = ++copyRequest
  // No await before the write, so it stays inside the click.
  void copyText(readSource()).then(async (copied) => {
    if (!copied && request === copyRequest) {
      await revealSourceForManualCopy()
    }
  })
}

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<template>
  <figure
    class="ghost-example"
    :data-example-layer="props.layer"
    :data-xray="xrayOn ? '' : undefined"
  >
    <figcaption class="ghost-example__header">
      <div class="ghost-example__intro">
        <div class="ghost-example__heading">
          <span class="ghost-example__title">{{ title }}</span>
          <span v-if="layer === 'headless'" class="ghost-example__badge">
            Headless
          </span>
        </div>
        <p v-if="description" class="ghost-example__description">
          {{ description }}
        </p>
      </div>
      <!--
        A plain group, not role="toolbar": a toolbar promises arrow-key roving,
        and a few buttons read fine as ordinary Tab stops. Copy is not here; it
        sits in the source strip with the code it copies.
      -->
      <div
        class="ghost-example__toolbar"
        role="group"
        :aria-label="`${title} actions`"
      >
        <!--
          Disclosure pattern: native buttons whose aria-expanded mirrors the
          region they control. Labels stay constant ("Code", "Width") so the
          controls do not change width or name when toggled; state is
          announced via aria-expanded and shown by the chevron.
        -->
        <GhostButton
          v-if="slots.source"
          :id="sourceToggleId"
          class="ghost-example__toggle"
          type="button"
          size="sm"
          variant="ghost"
          tone="neutral"
          :aria-expanded="sourceOpen ? 'true' : 'false'"
          :aria-controls="sourceRegionId"
          :aria-label="`${title} source code`"
          @click="toggleSource"
        >
          <svg
            class="ghost-example__chevron"
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="12"
            height="12"
          >
            <path
              d="M6 3.5 10.5 8 6 12.5"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.75"
            />
          </svg>
          Code
        </GhostButton>
        <!--
          A toggle button, not a disclosure: it changes how the canvas is
          drawn rather than revealing a region, so state is aria-pressed and
          the label stays "X-ray". It sits before Width so Width stays the
          last toggle: Tab from Width lands in the width band it opens.
        -->
        <GhostButton
          class="ghost-example__toggle ghost-example__xray-toggle"
          type="button"
          size="sm"
          variant="ghost"
          tone="neutral"
          :aria-pressed="xrayOn ? 'true' : 'false'"
          :aria-label="`${title} X-ray`"
          @click="xrayOn = !xrayOn"
        >
          <svg
            class="ghost-example__xray-icon"
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="12"
            height="12"
          >
            <rect
              x="2"
              y="2"
              width="12"
              height="12"
              rx="1.5"
              fill="none"
              stroke="currentColor"
              stroke-dasharray="2.5 2"
              stroke-width="1.5"
            />
            <rect x="5" y="5" width="6" height="6" rx="1" fill="currentColor" />
          </svg>
          X-ray
        </GhostButton>
        <GhostButton
          :id="widthToggleId"
          class="ghost-example__toggle"
          type="button"
          size="sm"
          variant="ghost"
          tone="neutral"
          :aria-expanded="widthOpen ? 'true' : 'false'"
          :aria-controls="widthRegionId"
          :aria-label="`${title} preview width`"
          @click="toggleWidth"
        >
          <svg
            class="ghost-example__chevron"
            aria-hidden="true"
            viewBox="0 0 16 16"
            width="12"
            height="12"
          >
            <path
              d="M6 3.5 10.5 8 6 12.5"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.75"
            />
          </svg>
          Width
        </GhostButton>
        <slot name="actions" />
      </div>
    </figcaption>

    <div
      v-if="slots.controls"
      class="ghost-example__controls"
      role="group"
      :aria-label="`${title} controls`"
    >
      <slot name="controls" />
    </div>

    <!--
      Native fieldset: the legend names the radio group and the range, and
      radios give arrow-key selection without custom key handling. The report
      is described-by text rather than a live region so dragging the range
      does not double-announce every pixel.
    -->
    <fieldset
      v-show="widthOpen"
      :id="widthRegionId"
      ref="widthRegion"
      class="ghost-example__width"
      data-testid="ghost-example-width"
      :aria-labelledby="widthLegendId"
    >
      <legend :id="widthLegendId" class="ghost-example__width-legend">
        Preview width
      </legend>
      <div class="ghost-example__width-presets">
        <label
          v-for="preset in DEMO_PREVIEW_PRESETS"
          :key="preset"
          class="ghost-example__width-preset"
        >
          <input
            class="ghost-example__width-radio"
            type="radio"
            :name="widthRadioName"
            :value="preset"
            :checked="requestedWidth === preset"
            :aria-describedby="widthReportId"
            @change="requestedWidth = preset"
          />
          <span>{{ preset === 'auto' ? 'Auto' : preset }}</span>
        </label>
      </div>
      <input
        class="ghost-example__width-range"
        type="range"
        :min="DEMO_PREVIEW_MIN_WIDTH"
        :max="rangeMax"
        step="1"
        :value="rangeValue"
        :aria-labelledby="widthLegendId"
        :aria-valuetext="`${String(rangeValue)} pixels`"
        :aria-describedby="widthReportId"
        @input="onRangeInput"
      />
      <span
        :id="widthReportId"
        class="ghost-example__width-report"
        data-testid="ghost-example-width-report"
      >
        {{ widthReport }}
      </span>
    </fieldset>

    <div
      ref="preview"
      class="ghost-example__preview"
      data-testid="ghost-example-preview"
    >
      <!--
        Narrows the demo to the preview width. It deliberately has no
        `position`, transform, or `contain: layout`: inline popovers (`:portal="false"`) must keep
        `.ghost-example__preview` as their containing block, otherwise the
        stage's horizontal scroll box would start clipping them.
      -->
      <div
        class="ghost-example__viewport"
        data-testid="ghost-example-viewport"
        :data-constrained="appliedWidth === undefined ? undefined : ''"
        :style="
          requestedWidth === 'auto'
            ? undefined
            : { '--_demo-preview-width': `${String(requestedWidth)}px` }
        "
      >
        <div ref="stage" class="ghost-example__stage">
          <slot />
        </div>
      </div>
      <DemoXrayLayer v-if="xrayOn" :target="stage" />
    </div>

    <div
      v-if="slots.source"
      v-show="sourceOpen"
      :id="sourceRegionId"
      ref="sourceRegion"
      class="ghost-example__source"
      data-testid="ghost-example-source"
      role="region"
      :aria-label="`${title} source`"
    >
      <slot name="source-note" :read-source="readSource" />
      <!--
        The same header strip as a plain markdown fence: file label at the
        start, Copy at the end. It sits above the fence rather than over it,
        so long lines scroll underneath and the first line is never covered.
        The fence's own label and copy control are hidden in
        `docs-theme.css`, so each example renders one Copy.
      -->
      <div
        class="ghost-example__source-strip"
        data-testid="ghost-example-source-strip"
      >
        <span class="ghost-example__source-label">
          {{ sourceLabel ?? 'vue' }}
        </span>
        <button
          class="ghost-example__copy"
          type="button"
          :aria-label="`Copy ${title} source`"
          :data-copied="copyState === 'copied' ? '' : undefined"
          :data-state="copyState"
          @click="copySource"
        >
          <CopyCodeIcon />
        </button>
        <!--
          Always rendered (empty when idle) so assistive technology has
          registered the live region before the first message arrives.
          "Copied" is announced only; the icon's checkmark shows it.
        -->
        <span
          class="ghost-example__copy-status"
          v-bind="copyLiveRegionProps"
          :data-state="copyState"
        >
          <span :key="copyAnnouncement.key">{{ copyAnnouncement.text }}</span>
        </span>
      </div>
      <slot name="source" />
    </div>
  </figure>
</template>
