<script setup lang="ts">
import {
  inject,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostButtonExposed } from './ghost-button'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPromptComposerContextKey,
  type GhostPromptComposerStopExposed,
} from './ghost-prompt-composer'
import GhostButton from './GhostButton.vue'
import { createHeldKeyGuard } from './held-key-guard'
import { getActiveElement } from './use-auto-disclosure'

defineProps</* @vue-ignore */ GhostHostAttributes<'button'>>()

defineOptions({ inheritAttrs: false })

defineSlots<{
  /** Replaces the text, for example with an icon. Then pass `aria-label`. */
  default?(): unknown
}>()

const injected = inject(ghostPromptComposerContextKey)
if (!injected) {
  throw new Error(
    'GhostPromptComposerStop must be used inside GhostPromptComposer',
  )
}
const { busy, input, messages, stop } = injected
const isDisabled = injected.disabled

const attrs = useAttrs()
const button = useTemplateRef<GhostButtonExposed>('button')
const guardHeldKey = createHeldKeyGuard()

function handleClick(event: MouseEvent): void {
  // The later clicks of a multiple click ask for nothing new (P8).
  if (!event.defaultPrevented && event.detail <= 1) stop()
}

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
  return mergeProps(attrs, {
    class: 'ghost-prompt-composer-stop',
    'data-part': 'stop',
    ...(isDisabled.value ? { disabled: true } : {}),
    onClick: handleClick,
    onKeydown: guardHeldKey,
  })
}

/** Keeps the repeats of a key that went down on Stop out of the draft. */
function ignoreHeldKey(target: HTMLElement): void {
  function onKey(event: KeyboardEvent): void {
    if (event.type === 'keydown' && event.repeat) {
      event.preventDefault()
      return
    }
    target.removeEventListener('keydown', onKey)
    target.removeEventListener('keyup', onKey)
  }
  target.addEventListener('keydown', onKey)
  target.addEventListener('keyup', onKey)
}

/**
 * Before Stop goes away: keyboard focus on it moves to the input. After a tap
 * or click it does not, so a phone's keyboard stays closed (P12).
 */
function handOverFocus(): void {
  if (!button.value?.element?.matches(':focus-visible')) return
  void nextTick(() => {
    const target = input.value
    if (!target) return
    // Not when the app has moved focus itself. A shadow root reports none.
    const active = getActiveElement(target)
    if (active && active !== target.ownerDocument.body) return
    target.focus()
    ignoreHeldKey(target)
  })
}

watch(busy, (value) => {
  if (!value) handOverFocus()
})
onBeforeUnmount(handOverFocus)

defineExpose<GhostPromptComposerStopExposed>({
  get element() {
    return button.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    button.value?.focus(options)
  },
  blur() {
    button.value?.blur()
  },
})
</script>

<template>
  <GhostButton v-if="busy" ref="button" v-bind="getBindings()" type="button">
    <slot>{{ messages.stop ?? 'Stop' }}</slot>
  </GhostButton>
</template>
