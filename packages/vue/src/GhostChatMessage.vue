<script setup lang="ts">
import { computed, onBeforeUpdate, shallowRef, useAttrs } from 'vue'

import type { GhostChatMessageProps } from './ghost-chat-message'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostChatMessage } from './use-ghost-chat-message'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    GhostChatMessageProps & /* @vue-ignore */ GhostHostAttributes<'article'>
  >(),
  {
    side: 'start',
    status: 'complete',
    typingLabel: 'Typing',
  },
)

const slots = defineSlots<{
  /** Usually a GhostAvatar; mark it aria-hidden when the header names the author. */
  avatar?(): unknown
  /** Author name and time. Becomes the message's accessible name. */
  header?(): unknown
  /** Message content. Not rendered while `status` is `typing`. */
  default?(): unknown
  /** Delivery state, actions, and reactions. */
  footer?(): unknown
}>()

const attrs = useAttrs()
// Slot presence is not reactive. Regrouping a conversation can add or
// remove just the header while the message and its status stay the same.
const hasHeader = shallowRef(slots.header !== undefined)
onBeforeUpdate(() => {
  hasHeader.value = slots.header !== undefined
})

const {
  rootProps,
  avatarProps,
  headerProps,
  bubbleProps,
  footerProps,
  typingProps,
} = useGhostChatMessage({
  side: () => props.side,
  status: () => props.status,
  hasHeader,
})

const hostAttrs = computed(() => {
  const own: Record<string, unknown> = { ...rootProps.value }
  // A consumer name replaces the default header name (CM4).
  if (attrs['aria-label'] != null || attrs['aria-labelledby'] != null) {
    delete own['aria-labelledby']
  }
  return {
    ...attrs,
    ...own,
    class: [attrs.class, rootProps.value.class],
  }
})
</script>

<template>
  <article v-bind="hostAttrs">
    <div v-if="slots.avatar" v-bind="avatarProps"><slot name="avatar" /></div>
    <div v-if="slots.header" v-bind="headerProps"><slot name="header" /></div>
    <div v-bind="bubbleProps">
      <span v-if="status === 'typing'" v-bind="typingProps">
        <span data-part="typing-dot" aria-hidden="true" />
        <span data-part="typing-dot" aria-hidden="true" />
        <span data-part="typing-dot" aria-hidden="true" />
        <GhostVisuallyHidden>{{ typingLabel }}</GhostVisuallyHidden>
      </span>
      <slot v-else />
    </div>
    <div v-if="slots.footer" v-bind="footerProps"><slot name="footer" /></div>
  </article>
</template>
