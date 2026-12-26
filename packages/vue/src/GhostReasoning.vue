<script setup lang="ts">
import { computed, useAttrs, useSlots, useTemplateRef } from 'vue'

import type {
  GhostCollapsibleContentExposed,
  GhostCollapsibleTriggerExposed,
} from './ghost-collapsible'
import { useConfigMessages } from './ghost-config-provider'
import type {
  GhostReasoningExposed,
  GhostReasoningProps,
  GhostReasoningSlotProps,
} from './ghost-reasoning'
import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostReasoning } from './use-ghost-reasoning'
import { isEmptyChildren } from './vnode-content'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostReasoningProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    status: 'complete',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    collapseOnComplete: true,
    messages: () => ({}),
  },
)

const configMessages = useConfigMessages('reasoning', () => props.messages)

const emit = defineEmits<{
  /** Emitted when the reader toggles, and when a status change moves it. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  /** The summaries. Any markup. */
  default?(props: GhostReasoningSlotProps): unknown
  /** Replaces the label text. Inside the button: text and inline markup only. */
  label?(props: GhostReasoningSlotProps): unknown
}>()

const attrs = useAttrs()
// Untyped view of the same slots, for the content check.
const provided = useSlots()
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<GhostCollapsibleTriggerExposed>('trigger')
const content = useTemplateRef<GhostCollapsibleContentExposed>('content')

// The ids stay with GhostCollapsible, which has them on both parts from the
// first render, on the server too.
const { isOpen, toggle } = useGhostReasoning({
  status: () => props.status,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  collapseOnComplete: () => props.collapseOnComplete,
  onOpenChange: (open) => {
    emit('update:open', open)
  },
  contentElement: () => content.value?.element,
})

const slotProps = computed((): GhostReasoningSlotProps => ({
  status: props.status,
  open: isOpen.value,
}))

const label = computed(() =>
  props.status === 'streaming'
    ? (configMessages.value?.streaming ?? 'Reasoning in progress')
    : (configMessages.value?.complete ?? 'Reasoning'),
)

let hadContent = false

/**
 * Whether to render the button (R7). Called while rendering, so an empty slot's
 * own state is tracked and brings the button in when content arrives. After
 * that the button stays, so focus on it is never lost, and the slot runs once.
 */
function hasContent(): boolean {
  if (!hadContent) {
    const nodes = provided['default']?.(slotProps.value)
    hadContent = nodes !== undefined && !isEmptyChildren(nodes)
  }
  return hadContent
}

// The themed wrapper marks the root. The parts need the mark too: it turns on
// the animated panel, also outside a theme scope.
const partAttrs = computed(() =>
  'data-themed' in attrs ? { 'data-themed': '' } : {},
)

defineExpose<GhostReasoningExposed>({
  get element() {
    return root.value
  },
  focus(options?: FocusOptions) {
    trigger.value?.focus(options)
  },
  blur() {
    trigger.value?.blur()
  },
})
</script>

<template>
  <div
    v-bind="{ ...attrs, class: ['ghost-reasoning', attrs.class] }"
    ref="root"
    data-part="root"
    :data-status="status"
    :data-state="hasContent() ? (isOpen ? 'open' : 'closed') : undefined"
  >
    <GhostCollapsible v-if="hasContent()" :open="isOpen" @update:open="toggle">
      <GhostCollapsibleTrigger ref="trigger" v-bind="partAttrs">
        <slot name="label" v-bind="slotProps">{{ label }}</slot>
      </GhostCollapsibleTrigger>
      <GhostCollapsibleContent ref="content" v-bind="partAttrs">
        <slot v-bind="slotProps" />
      </GhostCollapsibleContent>
    </GhostCollapsible>
    <span v-else data-part="label">
      <slot name="label" v-bind="slotProps">{{ label }}</slot>
    </span>
  </div>
</template>
