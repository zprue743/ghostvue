<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostMentionContextKey,
  type GhostMentionOptionExposed,
  type GhostMentionOptionSlotProps,
  type MentionOption,
} from './ghost-mention'
import { useGhostId } from './use-ghost-id'

const props = withDefaults(
  defineProps<
    {
      /** Identity, reported by `select`. Unique in the open list. */
      value: string
      /** The word for this suggestion: visible and inserted text by default. */
      textValue: string
      /**
       * Exact replacement for the trigger text. Defaults to the trigger
       * followed by `textValue`. An empty string removes the trigger text.
       */
      insertText?: string | undefined
      /** Shown but not chosen. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  { insertText: undefined, disabled: false },
)

defineSlots<{ default?(props: GhostMentionOptionSlotProps): unknown }>()

const injected = inject(ghostMentionContextKey)
if (!injected) {
  throw new Error('GhostMentionOption must be used inside GhostMention')
}
const context = injected

const host = useTemplateRef<HTMLElement>('host')
const optionId = useGhostId('ghost-mention-option')

const option: MentionOption = {
  // The element's own id, because an `id` attribute replaces the default.
  id: () => host.value?.id ?? optionId.value,
  value: () => props.value,
  text: () => props.textValue,
  insertText: () => props.insertText,
  disabled: () => props.disabled,
  element: () => host.value,
}
const isHighlighted = computed(() => context.highlighted.value === option)

onMounted(() => {
  context.options.add(option)
})
onBeforeUnmount(() => {
  context.options.delete(option)
})

defineExpose<GhostMentionOptionExposed>({
  get element() {
    return host.value
  },
})
</script>

<template>
  <div
    :id="optionId"
    ref="host"
    class="ghost-mention-option"
    role="option"
    :aria-selected="isHighlighted"
    :aria-disabled="disabled || undefined"
    data-part="option"
    :data-highlighted="isHighlighted ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    @click="context.choose(option)"
    @pointermove="context.highlight(option)"
  >
    <slot :highlighted="isHighlighted">{{ textValue }}</slot>
  </div>
</template>
