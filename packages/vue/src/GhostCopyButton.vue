<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from 'vue'

import { warnUnnamedButton } from './button-name-diagnostic'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type {
  GhostCopyButtonEmits,
  GhostCopyButtonExposed,
  GhostCopyButtonProps,
  GhostCopyButtonSlotProps,
} from './ghost-copy-button'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostClipboard } from './use-ghost-clipboard'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * A button and its status element as two roots (docs/components/
 * copy-button-spec.md, C2): inside the button the status text would become
 * part of the button's name, and a wrapper element would take the button's
 * place in a flex or grid layout.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostCopyButtonProps &
      /* @vue-ignore */ GhostHostAttributes<'button', 'disabled' | 'type'>
  >(),
  {
    disabled: false,
    copiedDuration: 2000,
    messages: () => ({}),
  },
)

const emit = defineEmits<GhostCopyButtonEmits>()

defineSlots<{
  /** Button content. Keep its text the same in every state. */
  default?(slotProps: GhostCopyButtonSlotProps): unknown
}>()

// With two roots Vue gives neither the consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs()
const element = useTemplateRef<HTMLButtonElement>('element')

const configMessages = useConfigMessages('copyButton', () => props.messages)

const { state, announcement, liveRegionProps, copy, reset } = useGhostClipboard(
  {
    copiedDuration: () => props.copiedDuration,
    messages: () => configMessages.value,
  },
)

// Outdates the event of an older write, as useGhostClipboard does for its state.
let latestRequest = 0

function retire(): void {
  latestRequest += 1
  reset()
}

// Runs in the caller's task up to the write, so the write starts inside the
// user gesture. An error from a `text` function rejects.
async function write(): Promise<boolean> {
  if (props.disabled) return false
  // Also when `text` throws: an older write must not report after that.
  retire()
  const request = latestRequest
  const text = typeof props.text === 'function' ? props.text() : props.text
  const ok = await copy(text)
  if (request === latestRequest) emit('copySettled', { text, ok })
  return ok
}

// A button reused for another record must not say "Copied" about a value
// nobody copied. A new function is not a new text: inline arrows change on
// every parent render.
watch(() => typeof props.text === 'string' && props.text, retire)

onBeforeUnmount(retire)

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    // As in GhostButton: a parent may add the name from its own mounted hook.
    await nextTick()
    await nextTick()
    if (element.value) warnUnnamedButton(element.value)
  })
}

function handleClick(event: MouseEvent): Promise<boolean> | undefined {
  // Consumer listeners come first in the merged handler, so they can cancel.
  // Vue reports the rejection of a promise that a handler returns.
  return event.defaultPrevented ? undefined : write()
}

defineExpose<GhostCopyButtonExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
  copy: write,
})
</script>

<template>
  <button
    ref="element"
    v-bind="{ ...$attrs, ...scopeAttrs() }"
    type="button"
    class="ghost-copy-button"
    data-part="button"
    :data-state="state"
    :disabled="disabled"
    @click="handleClick"
  >
    <slot :state="state">{{ configMessages?.copy ?? 'Copy' }}</slot>
  </button>
  <span
    v-bind="liveRegionProps"
    class="ghost-copy-button-status"
    data-part="status"
    :style="visuallyHiddenStyle"
    ><span :key="announcement.key">{{ announcement.text }}</span></span
  >
</template>
