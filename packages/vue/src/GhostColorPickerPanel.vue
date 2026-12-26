<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue'

import { channelsToHex, type ColorPickerChannels } from './color-picker-color'
import { isInDisabledFieldset } from './disabled-fieldset'
import {
  ghostColorPickerContextKey,
  type GhostColorPickerPartExposed,
} from './ghost-color-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostInputExposed } from './ghost-input'
import { ghostPopoverContextKey } from './ghost-popover'
import GhostColorSwatch from './GhostColorSwatch.vue'
import GhostInput from './GhostInput.vue'
import GhostSlider from './GhostSlider.vue'
import { isImeComposing } from './is-ime-composing'
import { useTextDirection } from './text-direction'
import { useGhostId } from './use-ghost-id'

defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const context = inject(ghostColorPickerContextKey)
if (!context) {
  throw new Error('GhostColorPickerPanel must be used inside GhostColorPicker')
}
const {
  channels,
  color: current,
  disabled,
  draftInvalid,
  messages,
  restoreColor,
  setChannels,
  setColor,
  swatches,
  swatchIndex,
} = context

const panel = useTemplateRef<HTMLElement>('panel')
const area = useTemplateRef<HTMLElement>('area')
const hexField = useTemplateRef<GhostInputExposed>('hexField')
const panelId = useGhostId('ghost-color-picker-panel')
const { dir: direction, read: readDirection } = useTextDirection(panel)

interface ChannelSlider {
  channel: keyof ColorPickerChannels
  value: number
  max: number
  text: string
}
const sliders = computed(() => {
  const list: ChannelSlider[] = []
  const add = (
    channel: ChannelSlider['channel'],
    max: number,
    unit: string,
  ) => {
    // A hue just below 360 rounds past the end.
    const value = Math.min(Math.round(channels.value[channel]), max)
    list.push({ channel, value, max, text: `${String(value)}${unit}` })
  }
  add('hue', 359, '\u00b0')
  add('saturation', 100, '%')
  add('brightness', 100, '%')
  if (context.alpha.value) add('opacity', 100, '%')
  return list
})

// --- Prepared colors -------------------------------------------------------

const radios = () => [
  ...(panel.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ??
    []),
]

/** Matches the radios to the color after a refused or repeated choice. */
function syncRadios(): void {
  for (const [index, radio] of radios().entries()) {
    radio.checked = index === swatchIndex.value
  }
}
watch([context.changes, swatchIndex, swatches], syncRadios, { flush: 'post' })

// --- Focus -----------------------------------------------------------------

function firstControl(): HTMLElement | undefined {
  return (
    radios()[Math.max(swatchIndex.value, 0)] ??
    panel.value?.querySelector<HTMLElement>('[role="slider"]') ??
    undefined
  )
}
function focusPanel(options?: FocusOptions): void {
  firstControl()?.focus(options)
}

// Opening goes to the first control, also when the app puts others before it.
const inContent =
  inject(ghostPopoverContextKey, null)?.isOpen === context.isOpen
let marked: HTMLElement | undefined
function markFirstControl(): void {
  marked?.removeAttribute('data-autofocus')
  marked = inContent ? firstControl() : undefined
  marked?.setAttribute('data-autofocus', '')
}
watch([swatchIndex, swatches], markFirstControl, { flush: 'post' })

onMounted(() => {
  context.panelElement.value = panel.value
  context.focusContent.value = focusPanel
  markFirstControl()
})
onBeforeUnmount(() => {
  stopDrag?.()
  // A replacement panel may already have registered.
  if (context.focusContent.value !== focusPanel) return
  context.panelElement.value = null
  context.focusContent.value = null
})

// --- Area ------------------------------------------------------------------

let stopDrag: (() => void) | undefined

function onAreaPointerdown(event: PointerEvent): void {
  const element = area.value
  if (
    !element ||
    !event.isPrimary ||
    event.button !== 0 ||
    disabled.value ||
    isInDisabledFieldset(element)
  ) {
    return
  }
  stopDrag?.()

  const { pointerId } = event
  const start = { color: current.value, channels: channels.value }
  const isRtl = readDirection() === 'rtl'
  let box = element.getBoundingClientRect()
  const observer =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          box = element.getBoundingClientRect()
        })
      : undefined
  const listeners = new AbortController()
  let requested = ''

  const share = (distance: number, size: number) =>
    Math.round(Math.min(Math.max(distance / Math.max(size, 1), 0), 1) * 100)

  function move({ clientX, clientY }: PointerEvent): void {
    const saturation = share(
      isRtl ? box.right - clientX : clientX - box.left,
      box.width,
    )
    const brightness = 100 - share(clientY - box.top, box.height)
    // A controlled color can lag behind, so jitter would repeat its change.
    const next = `${String(saturation)} ${String(brightness)}`
    if (next === requested) return
    requested = next
    setChannels({ saturation, brightness })
  }
  function stop(): void {
    stopDrag = undefined
    observer?.disconnect()
    listeners.abort()
  }
  function cancel(): void {
    stop()
    restoreColor(start.color, start.channels)
  }
  stopDrag = stop

  // Missing in test environments such as jsdom.
  if (typeof element.setPointerCapture === 'function') {
    element.setPointerCapture(pointerId)
  }
  observer?.observe(element)
  const { signal } = listeners
  const forPointer =
    (handle: (pointer: PointerEvent) => void) => (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) handle(pointer)
    }
  element.addEventListener('pointermove', forPointer(move), { signal })
  element.addEventListener('pointerup', forPointer(stop), { signal })
  element.addEventListener('pointercancel', forPointer(cancel), { signal })
  // Before the popover, or a dialog around the picker, closes on the same key.
  element.ownerDocument.addEventListener(
    'keydown',
    (key) => {
      if (key.key !== 'Escape' || isImeComposing(key)) return
      key.preventDefault()
      key.stopPropagation()
      cancel()
    },
    { capture: true, signal },
  )
  move(event)
}
watch(disabled, () => stopDrag?.())

// --- Text field ------------------------------------------------------------

function onHexKeydown(event: KeyboardEvent): void {
  if (isImeComposing(event)) return
  if (event.key === 'Enter') {
    // Never submits a form around the picker.
    event.preventDefault()
    context?.commitDraft('enter')
  } else if (event.key === 'Escape' && context?.hasDraft.value) {
    // The first Escape takes the edit back, and the next one closes.
    event.preventDefault()
    context.discardDraft()
  }
}

function onHexBlur(): void {
  // The window lost focus, not the field: the user may be copying a color.
  if (document.activeElement === hexField.value?.element) return
  context?.commitDraft('leave')
}

defineExpose<GhostColorPickerPartExposed>({
  get element() {
    return panel.value
  },
})
</script>

<template>
  <!-- An empty form attribute keeps the controls out of an owning form. -->
  <div
    ref="panel"
    role="group"
    class="ghost-color-picker-panel"
    data-part="panel"
    :data-dir="direction"
    :data-disabled="disabled ? '' : undefined"
    :style="{
      '--ghost-color-picker-hue': channels.hue,
      '--ghost-color-picker-color': channelsToHex(channels).slice(0, 7),
    }"
  >
    <div
      v-if="swatches.length > 0"
      role="radiogroup"
      :aria-label="messages.swatches"
      :aria-disabled="disabled || undefined"
      data-part="swatches"
    >
      <label
        v-for="(swatch, index) in swatches"
        :key="`${swatch.value} ${index}`"
        data-part="swatch-option"
        :data-state="index === swatchIndex ? 'checked' : 'unchecked'"
      >
        <input
          type="radio"
          form=""
          :name="`${panelId}-swatches`"
          :value="swatch.value"
          :checked="index === swatchIndex"
          :disabled="disabled"
          :aria-label="swatch.label"
          @change="setColor(swatch.value)"
        />
        <GhostColorSwatch :color="swatch.value" />
      </label>
    </div>
    <div
      ref="area"
      aria-hidden="true"
      data-part="area"
      :style="{ position: 'relative', touchAction: 'none' }"
      @pointerdown="onAreaPointerdown"
    >
      <span
        data-part="area-thumb"
        :style="{
          position: 'absolute',
          insetInlineStart: `${channels.saturation}%`,
          insetBlockStart: `${100 - channels.brightness}%`,
        }"
      ></span>
    </div>
    <GhostSlider
      v-for="slider in sliders"
      :key="slider.channel"
      form=""
      :data-part="slider.channel"
      :aria-label="messages[slider.channel]"
      :model-value="slider.value"
      :max="slider.max"
      :value-text="slider.text"
      :disabled="disabled"
      @update:model-value="setChannels({ [slider.channel]: $event })"
    />
    <label :for="`${panelId}-hex`">{{ messages.hex }}</label>
    <GhostInput
      :id="`${panelId}-hex`"
      ref="hexField"
      form=""
      data-part="hex"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      :model-value="context.text.value"
      :disabled="disabled"
      :invalid="context.invalid.value || draftInvalid"
      :aria-describedby="draftInvalid ? `${panelId}-error` : undefined"
      @update:model-value="context.setDraft"
      @keydown="onHexKeydown"
      @blur="onHexBlur"
    />
    <p :id="`${panelId}-error`" data-part="error" aria-live="polite">
      {{ draftInvalid ? messages.invalid : '' }}
    </p>
  </div>
</template>
