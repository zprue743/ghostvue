<script setup lang="ts">
import {
  computed,
  inject,
  onUnmounted,
  provide,
  shallowRef,
  watch,
  watchEffect,
} from 'vue'

import { ghostTooltipContextKey } from './ghost-tooltip'
import { ghostTooltipProviderContextKey } from './ghost-tooltip-provider'
import { useGhostTooltip } from './use-ghost-tooltip'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import { useSharedHoverTriggers } from './shared-hover-triggers'

// GhostTooltip renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostTooltip',
    'GhostTooltipTrigger or GhostTooltipContent',
  )
}

const tooltipProvider = inject(ghostTooltipProviderContextKey, null)

const props = withDefaults(
  defineProps<{
    /** Controlled open state. Omit for uncontrolled mode. */
    open?: boolean | undefined
    /** Initial open state when `open` is omitted. */
    defaultOpen?: boolean
    /** Milliseconds before showing after hover or focus begins. */
    delayDuration?: number | undefined
    /** Milliseconds before hiding after hover/focus leaves the trigger and content. */
    closeDelay?: number
    /** When `true`, hides immediately on pointer/focus leave and disables content hover. */
    disableHoverableContent?: boolean
    /** Keeps pointer and focus from opening the tooltip, and closes an open one. The triggers keep working. */
    disabled?: boolean
  }>(),
  {
    open: undefined,
    defaultOpen: false,
    delayDuration: undefined,
    closeDelay: 300,
    disableHoverableContent: false,
    disabled: false,
  },
)

const resolvedDelayDuration = computed(() => {
  if (props.delayDuration !== undefined) {
    return props.delayDuration
  }
  if (tooltipProvider) {
    return tooltipProvider.delayDuration.value
  }
  return 700
})

const emit = defineEmits<{
  /** Emitted when the open state transitions. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: {
    open: boolean
    /** The active trigger's `triggerValue` while the tooltip is open. */
    activeValue: string | undefined
  }): unknown
}>()

const {
  isOpen,
  open,
  close,
  triggerId: defaultTriggerId,
  contentId: defaultContentId,
} = useGhostTooltip({
  open: () => props.open,
  defaultOpen: () => props.defaultOpen && !props.disabled,
  onOpenChange: (next) => {
    emit('update:open', next)
  },
})

// Triggers with a `triggerValue` share the tooltip through `shared`. The timers
// and flags below serve the one trigger without one, and are idle otherwise.
const shared = useSharedHoverTriggers({
  component: 'GhostTooltip',
  defaultTriggerId,
  isOpen,
  open,
  close,
  openDelay: resolveScheduleOpenDelay,
  closeDelay: resolveCloseDelay,
  movesAtOnce: true,
  isDisabled: () => props.disabled,
})
const { activeValue, anchor } = shared

let openTimer: ReturnType<typeof setTimeout> | null = null
let closeTimer: ReturnType<typeof setTimeout> | null = null

const triggerPointer = shallowRef(false)
const triggerFocus = shallowRef(false)
const contentPointer = shallowRef(false)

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
  return triggerPointer.value || triggerFocus.value || contentPointer.value
}

function resolveScheduleOpenDelay(viaPointer: boolean): number {
  if (tooltipProvider) {
    return tooltipProvider.resolveOpenDelay(props.delayDuration, viaPointer)
  }
  return resolvedDelayDuration.value
}

function resolveCloseDelay(): number {
  return props.disableHoverableContent ? 0 : props.closeDelay
}

watch(
  isOpen,
  (nextOpen, previousOpen) => {
    // `hideImmediate` lets the provider close this tooltip when a sibling
    // opens, skipping `closeDelay` so two tips never overlap.
    if (nextOpen && previousOpen !== true) {
      tooltipProvider?.onTooltipDidOpen(hideImmediate)
    } else if (!nextOpen && previousOpen === true) {
      tooltipProvider?.onTooltipDidClose(hideImmediate)
    }
  },
  { immediate: true },
)

function scheduleOpen(viaPointer: boolean): void {
  clearCloseTimer()
  if (isOpen.value || props.disabled) {
    return
  }
  clearOpenTimer()
  const delay = resolveScheduleOpenDelay(viaPointer)
  openTimer = setTimeout(() => {
    openTimer = null
    if (shouldRemainOpen()) {
      open()
    }
  }, delay)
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
  }, resolveCloseDelay())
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
  scheduleOpen(true)
}

function notifyTriggerPointerLeave(): void {
  triggerPointer.value = false
  maybeScheduleClose()
}

function notifyTriggerFocusIn(): void {
  triggerFocus.value = true
  scheduleOpen(false)
}

function notifyTriggerFocusOut(): void {
  triggerFocus.value = false
  maybeScheduleClose()
}

function notifyContentPointerEnter(): void {
  if (props.disableHoverableContent) {
    return
  }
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

watchEffect(() => {
  if (!isOpen.value) {
    contentPointer.value = false
  }
})

watch(
  () => props.disabled,
  (isDisabled) => {
    if (isDisabled) hideImmediate()
  },
)

onUnmounted(() => {
  clearOpenTimer()
  clearCloseTimer()
  if (isOpen.value) {
    tooltipProvider?.onTooltipDidClose(hideImmediate)
  }
})

// `Escape` dismissal is registered by `GhostTooltipContent` through the shared
// dismissable-layer stack (escape-only), not by a document listener here, so
// a tooltip above a dialog or popover closes alone on the first `Escape`.

const customContentId = shallowRef<string | null>(null)

provide(ghostTooltipContextKey, {
  isOpen,
  delayDuration: resolvedDelayDuration,
  closeDelay: computed(() => props.closeDelay),
  disableHoverableContent: computed(() => props.disableHoverableContent),
  scheduleShow: () => {
    scheduleOpen(true)
  },
  cancelClose,
  hideImmediate,
  notifyTriggerPointerEnter,
  notifyTriggerPointerLeave,
  notifyTriggerFocusIn,
  notifyTriggerFocusOut,
  notifyContentPointerEnter,
  notifyContentPointerLeave,
  defaultTriggerId,
  defaultContentId,
  ...anchor,
  sharedTriggers: shared.context,
  contentId: computed(() => customContentId.value ?? defaultContentId.value),
  setContentId(id) {
    customContentId.value = id
  },
})
</script>

<template>
  <slot :open="isOpen" :active-value="activeValue" />
</template>
