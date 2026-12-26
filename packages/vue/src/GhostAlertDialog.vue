<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { logGhostCode } from './dev-codes'
import type {
  GhostAlertDialogEmits,
  GhostAlertDialogProps,
  GhostAlertDialogSlots,
} from './ghost-alert-dialog'
import type { GhostButtonExposed } from './ghost-button'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostDialogContentExposed } from './ghost-dialog'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostButton from './GhostButton.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import { useControllableState } from './use-controllable-state'
import { canTakeFocus } from './use-focus-scope'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

// Attributes go to the dialog surface, not to the root, which has no element.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostAlertDialogProps &
      /* @vue-ignore */ GhostHostAttributes<'div', 'role' | 'title'>
  >(),
  {
    open: undefined,
    defaultOpen: false,
    confirmDisabled: false,
    returnFocus: undefined,
    portalTo: undefined,
    messages: () => ({}),
  },
)

const emit = defineEmits<GhostAlertDialogEmits>()

defineSlots<GhostAlertDialogSlots>()

// The surface is rendered inside a portal, so Vue cannot give it the
// consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs()
const content = useTemplateRef<GhostDialogContentExposed>('content')
const cancelButton = useTemplateRef<GhostButtonExposed>('cancelButton')
const confirmButton = useTemplateRef<GhostButtonExposed>('confirmButton')

const configMessages = useConfigMessages('alertDialog', () => props.messages)

const isOpen = useControllableState<boolean>({
  prop: () => props.open,
  defaultValue: () => props.defaultOpen,
  onChange: (open) => {
    emit('update:open', open)
  },
})

/** Only while a promise is awaited, so a synchronous action shows no spinner. */
const pending = shallowRef(false)
const error = shallowRef('')

// The confirmation being worked on, or null. A result that finds another one
// here is late: the app closed the dialog, or unmounted it, in the meantime.
let current: symbol | null = null

function endRun(): void {
  current = null
  pending.value = false
}

watch(isOpen, (open) => {
  endRun()
  // Not on close: the text would vanish while the surface fades out.
  if (open) error.value = ''
})

onBeforeUnmount(endRun)

/** Escape, Cancel, a close control in the slot, and the trigger end up here. */
function requestOpen(open: boolean): void {
  if (!open) {
    if (current) return
    emit('cancel')
  }
  isOpen.value = open
}

async function confirm(): Promise<void> {
  if (current || props.confirmDisabled || !isOpen.value) return
  const run = (current = Symbol('confirmation'))
  // WebKit does not focus a button on click; the next press should retry.
  confirmButton.value?.focus({ preventScroll: true })
  error.value = ''

  let failure: { readonly error: unknown } | undefined
  try {
    const result = props.action()
    pending.value =
      typeof (result as { then?: unknown } | null | undefined)?.then ===
      'function'
    await result
  } catch (cause) {
    failure = { error: cause }
    if (process.env.NODE_ENV !== 'production') {
      logGhostCode('GHOST215', {
        error:
          cause instanceof Error
            ? (cause.stack ?? cause.message)
            : String(cause),
      })
    }
  }
  // One update later, an element that the action removed is gone, so focus is
  // not sent there. An earlier error is gone too, so the same text is announced
  // again.
  await nextTick()
  if (run !== current) return
  endRun()
  if (failure) {
    const failed =
      configMessages.value?.failed ?? 'That did not work. Try again.'
    error.value = typeof failed === 'function' ? failed(failure.error) : failed
  } else {
    isOpen.value = false
  }
}

/** Cancel changes nothing, so it comes first unless the slot asks for focus. */
function initialFocus(): HTMLElement | null {
  const designated =
    content.value?.element?.querySelector<HTMLElement>('[data-autofocus]')
  return canTakeFocus(designated)
    ? designated
    : (cancelButton.value?.element ?? null)
}

// Not the native attribute: a disabled button would drop focus. The state is
// what the button recipe styles.
const blocked = { 'aria-disabled': 'true', 'data-state': 'disabled' } as const
</script>

<template>
  <GhostDialog :open="isOpen" @update:open="requestOpen">
    <slot name="trigger" :open="isOpen" />
    <GhostDialogOverlay
      class="ghost-alert-dialog-overlay"
      :portal-to="portalTo"
      :data-themed="$attrs['data-themed']"
    />
    <GhostDialogContent
      v-bind="{ ...$attrs, ...scopeAttrs() }"
      ref="content"
      class="ghost-alert-dialog-content"
      role="alertdialog"
      :portal-to="portalTo"
      :initial-focus="initialFocus"
      :return-focus="returnFocus"
      :data-pending="pending ? '' : undefined"
    >
      <GhostDialogTitle>{{ title }}</GhostDialogTitle>
      <GhostDialogDescription>{{ description }}</GhostDialogDescription>
      <div v-if="$slots['default']" data-part="body">
        <slot :pending="pending" />
      </div>
      <div role="alert" data-part="error">{{ error }}</div>
      <span role="status" :style="visuallyHiddenStyle">{{
        pending ? (configMessages?.pending ?? 'Working') : ''
      }}</span>
      <div data-part="actions">
        <GhostButton
          ref="cancelButton"
          data-part="cancel"
          v-bind="pending ? blocked : {}"
          @click="requestOpen(false)"
          >{{ configMessages?.cancel ?? 'Cancel' }}</GhostButton
        >
        <GhostButton
          ref="confirmButton"
          data-part="confirm"
          :loading="pending"
          v-bind="confirmDisabled && !pending ? blocked : {}"
          @click="confirm"
          >{{ confirmLabel }}</GhostButton
        >
      </div>
    </GhostDialogContent>
  </GhostDialog>
</template>
