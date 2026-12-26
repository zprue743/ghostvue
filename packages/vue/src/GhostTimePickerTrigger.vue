<script setup lang="ts">
import { inject, onBeforeUnmount, useAttrs, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTimePickerContextKey,
  type GhostTimePickerPartExposed,
} from './ghost-time-picker'
import { invokeAttrHandler } from './invoke-attr-handler'

defineProps</* @vue-ignore */ GhostHostAttributes<'button'>>()

defineOptions({ inheritAttrs: false })

defineSlots<{
  /** Visible content. Defaults to a decorative clock. */
  default(): unknown
}>()

const injected = inject(ghostTimePickerContextKey)
if (!injected) {
  throw new Error('GhostTimePickerTrigger must be used inside GhostTimePicker')
}
const context = injected

const attrs = useAttrs()
const element = useTemplateRef<HTMLButtonElement>('element')

const OWN_ATTRS = new Set([
  'class',
  'onClick',
  'onFocusout',
  'onMousedown',
  'type',
])

// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs(): Record<string, unknown> {
  const rest = Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)),
  )
  const isOpen = context.isOpen.value
  return {
    // The arrow keys of the input open the same list.
    tabindex: -1,
    'aria-label':
      attrs['aria-labelledby'] === undefined
        ? context.messages.value.trigger
        : undefined,
    ...rest,
    type: 'button',
    'aria-expanded': String(isOpen),
    'aria-controls': context.contentId.value,
    disabled: !context.canOpen.value || undefined,
    'data-part': 'trigger',
    'data-state': isOpen ? 'open' : 'closed',
  }
}

/** Focus stays in the input, so pressing the button commits nothing. */
function handleMousedown(event: MouseEvent): void {
  invokeAttrHandler(attrs['onMousedown'], event)
  event.preventDefault()
}

function handleClick(event: MouseEvent): void {
  invokeAttrHandler(attrs['onClick'], event)
  if (event.defaultPrevented || !context.canOpen.value) return
  if (context.isOpen.value) context.close()
  else context.openList()
  context.inputElement.value?.focus({ preventScroll: true })
}

function handleFocusout(event: FocusEvent): void {
  invokeAttrHandler(attrs['onFocusout'], event)
  context.handleFocusOut(event)
}

watch(
  element,
  (button) => {
    context.triggerElement.value = button
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  context.triggerElement.value = null
})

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
</script>

<template>
  <button
    ref="element"
    :class="['ghost-time-picker-trigger', attrs['class']]"
    v-bind="hostAttrs()"
    @mousedown="handleMousedown"
    @click="handleClick"
    @focusout="handleFocusout"
  >
    <slot>
      <svg
        aria-hidden="true"
        focusable="false"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="8" cy="8" r="6.25" />
        <path d="M8 4.5V8l2.25 1.5" />
      </svg>
    </slot>
  </button>
</template>
