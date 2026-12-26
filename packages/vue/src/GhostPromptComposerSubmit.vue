<script setup lang="ts">
import { inject, mergeProps, useAttrs, useTemplateRef } from 'vue'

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

const guardHeldKey = createHeldKeyGuard()

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
  return mergeProps(attrs, {
    class: 'ghost-prompt-composer-submit',
    'data-part': 'submit',
    // Stays focusable, so sending does not drop focus (P12).
    'aria-disabled': isDisabled.value || canSend.value ? undefined : 'true',
    ...(isDisabled.value ? { disabled: true } : {}),
    onClick: handleClick,
    onKeydown: guardHeldKey,
  })
}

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
  <GhostButton ref="button" v-bind="getBindings()" type="submit">
    <slot>{{ messages.send ?? 'Send' }}</slot>
  </GhostButton>
</template>
