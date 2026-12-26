<script setup lang="ts">
import {
  computed,
  onUnmounted,
  provide,
  shallowRef,
  watch,
  watchEffect,
} from 'vue'

import { ghostHoverCardContextKey } from './ghost-hover-card'
import { useGhostHoverCard } from './use-ghost-hover-card'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import { useSharedHoverTriggers } from './shared-hover-triggers'

// GhostHoverCard renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostHoverCard',
    'GhostHoverCardTrigger or GhostHoverCardContent',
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
    /** Milliseconds before showing after hover or focus begins. */
    openDelay?: number
    /** Milliseconds before hiding after hover/focus leaves the trigger and content. */
    closeDelay?: number
    /** When `true`, `Escape` dismisses the open card via `useDismissableLayer`. */
    closeOnEscape?: boolean
    /** Keeps pointer and focus from opening the card, and closes an open one. The triggers keep working. */
    disabled?: boolean
  }>(),
  {
    open: undefined,
    defaultOpen: false,
    openDelay: 700,
    closeDelay: 300,
    closeOnEscape: true,
    disabled: false,
  },
)

const emit = defineEmits<{
  /** Emitted when the open state transitions. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: {
    open: boolean
    close: () => void
    /** The active trigger's `triggerValue` while the card is open. */
    activeValue: string | undefined
  }): unknown
}>()

const {
  isOpen,
  open,
  close,
  triggerId: defaultTriggerId,
  contentId: defaultContentId,
} = useGhostHoverCard({
  open: () => props.open,
  defaultOpen: () => props.defaultOpen && !props.disabled,
  onOpenChange: (next) => {
    emit('update:open', next)
  },
})

const contentElement = shallowRef<HTMLElement | null>(null)

// Triggers with a `triggerValue` share the card through `shared`. The timers and
// flags below serve the one trigger without one, and are idle otherwise.
const shared = useSharedHoverTriggers({
  component: 'GhostHoverCard',
  defaultTriggerId,
  isOpen,
  open,
  close,
  openDelay: () => props.openDelay,
  closeDelay: () => props.closeDelay,
  isDisabled: () => props.disabled,
  contentElement: () => contentElement.value,
})
const { activeValue, anchor } = shared
const { triggerElement } = anchor

let openTimer: ReturnType<typeof setTimeout> | null = null
let closeTimer: ReturnType<typeof setTimeout> | null = null

const triggerPointer = shallowRef(false)
const triggerFocus = shallowRef(false)
const contentPointer = shallowRef(false)
const contentFocus = shallowRef(false)

function clearOpenTimer(): void {
  if (openTimer !== null) {
    clearTimeout(openTimer)
    openTimer = null
  }
}

function clearCloseTimer(): void {
  if (closeTimer !== null) {
    clearTimeout(closeTimer)
    closeTimer = null
  }
}

function shouldRemainOpen(): boolean {
  return (
    triggerPointer.value ||
    triggerFocus.value ||
    contentPointer.value ||
    contentFocus.value
  )
}

function scheduleOpen(): void {
  clearCloseTimer()
  if (isOpen.value || props.disabled) {
    return
  }
  clearOpenTimer()
  openTimer = setTimeout(() => {
    openTimer = null
    if (shouldRemainOpen()) {
      open()
    }
  }, props.openDelay)
}

function cancelClose(): void {
  if (shared.hasTriggers()) {
    shared.cancelClose()
  }
  clearCloseTimer()
}

function maybeScheduleClose(): void {
  if (shouldRemainOpen()) {
    return
  }
  clearOpenTimer()
  if (!isOpen.value) {
    return
  }
  clearCloseTimer()
  closeTimer = setTimeout(() => {
    closeTimer = null
    if (!shouldRemainOpen()) {
      close()
    }
  }, props.closeDelay)
}

function hideImmediate(): void {
  if (shared.hasTriggers()) {
    shared.hide()
    return
  }
  clearOpenTimer()
  clearCloseTimer()
  if (isOpen.value) {
    close()
  }
}

function notifyTriggerPointerEnter(): void {
  triggerPointer.value = true
  scheduleOpen()
}

function notifyTriggerPointerLeave(): void {
  triggerPointer.value = false
  maybeScheduleClose()
}

function notifyTriggerFocusIn(): void {
  triggerFocus.value = true
  scheduleOpen()
}

function notifyTriggerFocusOut(relatedTarget: EventTarget | null): void {
  if (
    relatedTarget instanceof Node &&
    triggerElement.value?.contains(relatedTarget)
  ) {
    return
  }
  triggerFocus.value = false
  if (
    relatedTarget instanceof Node &&
    contentElement.value?.contains(relatedTarget)
  ) {
    cancelClose()
    return
  }
  maybeScheduleClose()
}

function notifyContentPointerEnter(): void {
  if (shared.hasTriggers()) {
    shared.contentPointerEnter()
    return
  }
  contentPointer.value = true
  cancelClose()
}

function notifyContentPointerLeave(): void {
  if (shared.hasTriggers()) {
    shared.contentPointerLeave()
    return
  }
  contentPointer.value = false
  maybeScheduleClose()
}

function notifyContentFocusIn(): void {
  if (shared.hasTriggers()) {
    shared.contentFocusIn()
    return
  }
  contentFocus.value = true
  cancelClose()
}

function notifyContentFocusOut(relatedTarget: EventTarget | null): void {
  if (
    relatedTarget instanceof Node &&
    contentElement.value?.contains(relatedTarget)
  ) {
    return
  }
  if (shared.hasTriggers()) {
    shared.contentFocusOut(relatedTarget)
    return
  }
  contentFocus.value = false
  if (
    relatedTarget instanceof Node &&
    triggerElement.value?.contains(relatedTarget)
  ) {
    cancelClose()
    return
  }
  maybeScheduleClose()
}

watchEffect(() => {
  if (!isOpen.value) {
    contentPointer.value = false
    contentFocus.value = false
  }
})

// Runs before the parts update, so focus inside the card can still leave it.
watch(
  () => props.disabled,
  (isDisabled) => {
    if (isDisabled) hideImmediate()
  },
)

onUnmounted(() => {
  clearOpenTimer()
  clearCloseTimer()
})

const customContentId = shallowRef<string | null>(null)

provide(ghostHoverCardContextKey, {
  isOpen,
  closeDelay: computed(() => props.closeDelay),
  closeOnEscape: computed(() => props.closeOnEscape),
  cancelClose,
  hideImmediate,
  notifyTriggerPointerEnter,
  notifyTriggerPointerLeave,
  notifyTriggerFocusIn,
  notifyTriggerFocusOut,
  notifyContentPointerEnter,
  notifyContentPointerLeave,
  notifyContentFocusIn,
  notifyContentFocusOut,
  defaultTriggerId,
  defaultContentId,
  ...anchor,
  sharedTriggers: shared.context,
  contentId: computed(() => customContentId.value ?? defaultContentId.value),
  contentElement,
  setContentElement(element) {
    contentElement.value = element
  },
  setContentId(id) {
    customContentId.value = id
  },
})
</script>

<template>
  <slot :open="isOpen" :close="close" :active-value="activeValue" />
</template>
