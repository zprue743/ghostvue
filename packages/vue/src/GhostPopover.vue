<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue'

import { ghostPopoverContextKey } from './ghost-popover'
import { useGhostPopover } from './use-ghost-popover'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'

// GhostPopover renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostPopover',
    'GhostPopoverTrigger or GhostPopoverContent',
  )
}

// Explicit `open: undefined` prevents Vue from coercing an omitted boolean prop
// to `false`, preserving uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<{
    /** Controlled open state. Omit for uncontrolled mode. */
    open?: boolean | undefined
    /** Initial open state when `open` is omitted. */
    defaultOpen?: boolean
  }>(),
  {
    open: undefined,
    defaultOpen: false,
  },
)

const emit = defineEmits<{
  /** Emitted when the open state transitions. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: { open: boolean; close: () => void }): unknown
}>()

const {
  isOpen,
  open: openPopover,
  close,
  toggle,
  triggerId: defaultTriggerId,
  contentId: defaultContentId,
} = useGhostPopover({
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  onOpenChange: (next) => {
    emit('update:open', next)
  },
})

// Record whether the root started open at setup so `defaultOpen` / initial
// `open: true` does not steal focus on page load, while lazily mounted content
// (`v-if="open"` on the root slot) still autofocuses when opened after setup.
const openedAtMount = shallowRef(isOpen.value)
watch(isOpen, (open) => {
  if (!open) {
    openedAtMount.value = false
  }
})

const customTriggerId = shallowRef<string | null>(null)
const customContentId = shallowRef<string | null>(null)
const triggerRegistered = shallowRef(false)
const triggerElement = shallowRef<HTMLElement | null>(null)

provide(ghostPopoverContextKey, {
  isOpen,
  open: openPopover,
  close,
  toggle,
  defaultTriggerId,
  defaultContentId,
  triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
  contentId: computed(() => customContentId.value ?? defaultContentId.value),
  triggerRegistered,
  triggerElement,
  openedAtMount,
  setTriggerElement(element) {
    triggerElement.value = element
  },
  setTriggerId(id) {
    customTriggerId.value = id
  },
  setTriggerRegistered(registered) {
    triggerRegistered.value = registered
  },
  setContentId(id) {
    customContentId.value = id
  },
})
</script>

<template>
  <slot :open="isOpen" :close="close" />
</template>
