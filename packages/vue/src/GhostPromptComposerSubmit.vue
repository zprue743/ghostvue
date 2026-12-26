<script setup lang="ts">
import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue'

import type { GhostButtonExposed } from './ghost-button'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPromptComposerContextKey,
  type GhostPromptComposerSubmitExposed,
} from './ghost-prompt-composer'
import GhostButton from './GhostButton.vue'
import { createHeldKeyGuard } from './held-key-guard'

defineProps</* @vue-ignore */ GhostHostAttributes<'button'>>()

defineOptions({ inheritAttrs: false })

defineSlots<{
  /** Replaces the text, for example with an icon. Then pass `aria-label`. */
  default?(): unknown
}>()

const injected = inject(ghostPromptComposerContextKey)
if (!injected) {
  throw new Error(
    'GhostPromptComposerSubmit must be used inside GhostPromptComposer',
  )
}
const { canSend, canSubmit, messages } = injected
const isDisabled = injected.disabled

const attrs = useAttrs()
const button = useTemplateRef<GhostButtonExposed>('button')

function handleClick(event: MouseEvent): void {
  // Before the form is asked to submit, so it does not validate either (P2).
  if (!canSubmit()) event.preventDefault()
}

const bindings = computed(() =>
  mergeProps(attrs, {
    class: 'ghost-prompt-composer-submit',
    'data-part': 'submit',
    // Stays focusable, so sending does not drop focus (P12).
    'aria-disabled': isDisabled.value || canSend.value ? undefined : 'true',
    ...(isDisabled.value ? { disabled: true } : {}),
    onClick: handleClick,
    onKeydown: createHeldKeyGuard(),
  }),
)

defineExpose<GhostPromptComposerSubmitExposed>({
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
  <GhostButton ref="button" v-bind="bindings" type="submit">
    <slot>{{ messages.send ?? 'Send' }}</slot>
  </GhostButton>
</template>
