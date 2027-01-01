<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { fitAvailableHeight } from './fit-available-height'
import type {
  GhostComboboxFlipOptions,
  GhostComboboxOffsetOptions,
  GhostComboboxPlacement,
  GhostComboboxShiftOptions,
  GhostComboboxStrategy,
} from './ghost-combobox'
import { usePortalDirection } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import {
  ghostTimePickerContextKey,
  type GhostTimePickerOption,
  type GhostTimePickerPartExposed,
} from './ghost-time-picker'
import GhostPortal from './GhostPortal.vue'
import { getInputFrame } from './input-group-frame'
import { invokeAttrHandler } from './invoke-attr-handler'
import { revealInContainer } from './reveal-in-container'
import { timePickerOptionId } from './time-picker-value'
import { useDismissableLayer } from './use-dismissable-layer'
import { usePopupFloating } from './use-floating'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Preferred side and alignment relative to the input. */
      placement?: GhostComboboxPlacement
      /** Distance or axis offsets passed to the floating layer. */
      offset?: GhostComboboxOffsetOptions | boolean | undefined
      /**
       * Moves to the other side when there is no room.
       * With `true`, it counts the last 8px before the edge as full.
       */
      flip?: boolean | GhostComboboxFlipOptions
      /**
       * Shifts along the input to stay in view.
       * With `true`, it stays 8px away from the edge.
       */
      shift?: boolean | GhostComboboxShiftOptions
      /** CSS positioning strategy. */
      strategy?: GhostComboboxStrategy
      /** Moves the list out of its place in the page while open. */
      portal?: boolean
      /**
       * Target of the portal. When not set, the nearest `GhostConfigProvider`
       * decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)

defineSlots<{
  /** Content of one time. Defaults to its text. */
  option(props: GhostTimePickerOption): unknown
}>()

const injected = inject(ghostTimePickerContextKey)
if (!injected) {
  throw new Error('GhostTimePickerContent must be used inside GhostTimePicker')
}
const context = injected

// In setup: the input renders first, so the server sends it as a plain input,
// and it becomes a combobox on hydration.
onBeforeUnmount(context.registerContent())

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')
const isOpen = context.isOpen

function optionId(option: GhostTimePickerOption): string {
  return timePickerOptionId(context.contentId.value, option)
}

function findOptionElement(
  surface: HTMLElement,
  option: GhostTimePickerOption | undefined,
): HTMLElement | null {
  return option
    ? surface.querySelector<HTMLElement>(`#${CSS.escape(optionId(option))}`)
    : null
}

const floating = usePopupFloating(
  () => getInputFrame(context.inputElement.value),
  element,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  fitAvailableHeight({
    property: '--ghost-time-picker-available-height',
    activeItem: (surface) =>
      findOptionElement(surface, context.nearestOption.value),
  }),
)
const isPositioned = computed(
  () => !context.inputElement.value || floating.isPositioned.value,
)

function revealNearest(align: 'center' | 'nearest'): void {
  const surface = element.value
  const option =
    surface && findOptionElement(surface, context.nearestOption.value)
  if (option) revealInContainer(option, surface, align)
}

// The list opens at the text's time and then follows typing and the arrow
// keys, because nothing scrolls it for `aria-activedescendant`.
watch(
  isPositioned,
  (positioned) => {
    if (positioned) revealNearest('center')
  },
  { immediate: true, flush: 'post' },
)
watch(
  () => context.nearestOption.value?.text,
  () => {
    if (isPositioned.value) revealNearest('nearest')
  },
  { flush: 'post' },
)

useDismissableLayer(element, {
  ignore: () => [context.inputElement.value, context.triggerElement.value],
  onDismiss: context.close,
})

watch(
  element,
  (surface) => {
    context.contentElement.value = surface
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  context.contentElement.value = null
})

const OWN_ATTRS = new Set(['class', 'onMousedown', 'style'])

const portalDirection = usePortalDirection(props)

// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs(): Record<string, unknown> {
  const rest = Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)),
  )
  return {
    ...rest,
    ...portalDirection(),
    'data-part': 'content',
    'data-state': 'open',
    'data-placement': floating.placement.value,
    style: [
      {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        visibility: isPositioned.value ? undefined : 'hidden',
      },
      attrs.style,
    ],
  }
}

function optionState(option: GhostTimePickerOption): string | undefined {
  if (option.disabled) return 'disabled'
  return option.selected ? 'checked' : undefined
}

/** Focus stays in the input while the list is pressed or scrolled. */
function handleMousedown(event: MouseEvent): void {
  invokeAttrHandler(attrs['onMousedown'], event)
  event.preventDefault()
}

async function handleOptionClick(option: GhostTimePickerOption): Promise<void> {
  if (option.disabled) return
  context.selectOption(option)
  await nextTick()
  context.inputElement.value?.focus({ preventScroll: true })
}

defineExpose<GhostTimePickerPartExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})

// The portal does not pass on the consumer's scope ID. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portal || !isOpen">
    <div
      v-if="isOpen"
      ref="element"
      v-bind="{ ...hostAttrs(), ...consumerScopeAttrs() }"
      :class="['ghost-time-picker-content', attrs['class']]"
      @mousedown="handleMousedown"
    >
      <div
        :id="context.contentId.value"
        role="listbox"
        :aria-label="context.messages.value.list"
        data-part="listbox"
      >
        <div
          v-for="option in context.options.value"
          :id="optionId(option)"
          :key="optionId(option)"
          role="option"
          :aria-selected="option.selected"
          :aria-disabled="option.disabled || undefined"
          data-part="option"
          :data-state="optionState(option)"
          :data-highlighted="
            option === context.highlightedOption.value ? '' : undefined
          "
          @click="handleOptionClick(option)"
        >
          <slot name="option" v-bind="option">{{ option.text }}</slot>
        </div>
      </div>
    </div>
  </GhostPortal>
</template>
