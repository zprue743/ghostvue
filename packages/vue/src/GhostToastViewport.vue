<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  queuePostFlushCb,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { useConfigField, usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import GhostToast from './GhostToast.vue'
import GhostToastAction from './GhostToastAction.vue'
import GhostToastClose from './GhostToastClose.vue'
import GhostToastDescription from './GhostToastDescription.vue'
import GhostToastTitle from './GhostToastTitle.vue'
import { isFocusable } from './get-tabbable-elements'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import {
  ghostToastProviderContextKey,
  ghostToastViewportContextKey,
  type GhostToastViewportElement,
  type GhostToastViewportExposed,
  type GhostToastViewportItemSlotProps,
  type GhostToastViewportSlotProps,
} from './ghost-toast'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { ToastStackItem, useToastStack } from './use-toast-stack'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Host element. Use `section` when the region should be a landmark. */
      as?: GhostToastViewportElement
      /** Teleport the region to `portalTo`, and both announcers to `document.body`, after mount. */
      portal?: boolean
      /**
       * Where the region is mounted when `portal` is on. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    portal: true,
    portalTo: undefined,
  },
)

defineSlots<{
  /** Replaces the whole stack. Render one `GhostToast` per item, keyed by `id`. */
  default?(props: GhostToastViewportSlotProps): unknown
  /**
   * Content of one toast. It fades out when it is dismissed if it renders one root
   * element with `data-ghost-toast`, as `GhostToast` does.
   */
  toast?(props: GhostToastViewportItemSlotProps): unknown
}>()

const context = inject(ghostToastProviderContextKey, null)
if (!context) {
  throw new Error('GhostToastViewport must be used inside GhostToastProvider')
}
const provider = context

const attrs = useAttrs()
const host = useTemplateRef<HTMLElement>('host')

const toasts = computed(() => provider.api.toasts.value)
const politeAnnouncement = computed(() => provider.politeAnnouncement.value)
const assertiveAnnouncement = computed(
  () => provider.assertiveAnnouncement.value,
)

const portalDirection = usePortalDirection(props)
const bindings = computed(() => {
  const own: Record<string, unknown> = {
    ...portalDirection(),
    role: 'region',
    'data-ghost-live': '',
    'data-part': 'viewport',
    class: 'ghost-toast-viewport',
    onFocusin: handleFocusin,
    onFocusout: handleFocusout,
  }
  // T3: a consumer `aria-labelledby` (or `aria-label`) names the region, and
  // the provider `label` default is dropped instead of competing with it.
  if (
    attrs['aria-labelledby'] === undefined &&
    attrs['aria-label'] === undefined
  ) {
    own['aria-label'] = provider.label.value
  }
  return mergeProps(attrs, own)
})

// The announcers sit outside the region so the hidden copy is not read twice
// while browsing it. Each carries `data-ghost-live` so a modal's inert
// background (ADR 0012) never silences them.
const politeBindings = {
  role: 'status',
  'aria-live': 'polite',
  'aria-atomic': 'true',
  'data-ghost-live': '',
  'data-part': 'announcer-polite',
  style: visuallyHiddenStyle,
} as const

const assertiveBindings = {
  role: 'alert',
  'aria-atomic': 'true',
  'data-ghost-live': '',
  'data-part': 'announcer-assertive',
  style: visuallyHiddenStyle,
} as const

/**
 * Element that had focus before focus entered the region (T5). Removing a
 * focused toast returns focus here instead of dropping it on `<body>`.
 */
let returnTarget: HTMLElement | null = null
/** Focused element inside the region, kept while a new target moves it. */
let focusedControl: HTMLElement | null = null

function handleFocusin(event: FocusEvent): void {
  focusedControl = event.target instanceof HTMLElement ? event.target : null
  const from = event.relatedTarget
  const region = host.value
  if (from instanceof Node && region?.contains(from)) {
    return
  }
  returnTarget = from instanceof HTMLElement ? from : null
}

function handleFocusout(event: FocusEvent): void {
  // Moving or removing the region can fire this too, in the middle of an
  // update. `afterMove` reads the control before that update has ended.
  void Promise.resolve().then(() => {
    if (focusedControl === event.target) focusedControl = null
  })
}

/**
 * Moving an element in the document drops its focus, and its toast may never
 * hear that the pointer or the focus left, which would pause it for good. Clear
 * both reasons and focus the same control again. A pointer that is still over a
 * toast enters it again by itself.
 */
function afterMove(): void {
  const control = focusedControl
  for (const { id } of toasts.value) {
    provider.setPaused(id, 'hover', false)
    provider.setPaused(id, 'focus', false)
  }
  // Not when the user has moved on since the app removed the target.
  if (
    control &&
    document.activeElement === document.body &&
    host.value?.contains(control)
  ) {
    const before = returnTarget
    control.focus({ preventScroll: true })
    returnTarget = before
  }
}

// The provider's target can change too.
watch(
  useConfigField('portalTo', () => props.portalTo),
  () => {
    const parent = host.value?.parentNode
    queuePostFlushCb(() => {
      if (host.value?.parentNode !== parent) afterMove()
    })
  },
)

function restoreFocus(): void {
  const target = returnTarget
  returnTarget = null
  if (target?.isConnected && isFocusable(target)) {
    target.focus({ preventScroll: true })
  }
}

provide(ghostToastViewportContextKey, { restoreFocus })

const { stack, setView, remove } = useToastStack(toasts, restoreFocus)

let detach: (() => void) | undefined

// T1: records created before this point waited silently; attaching promotes
// them, announces them, and starts their timers now that the live regions
// exist in the document.
onMounted(() => {
  detach = provider.attachViewport()
})

onBeforeUnmount(() => {
  detach?.()
})

function dismiss(id: string): void {
  provider.api.dismiss(id)
}

defineExpose<GhostToastViewportExposed>({
  get element() {
    return host.value
  },
})

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="props.portalTo" :disabled="!props.portal">
    <component
      :is="props.as"
      ref="host"
      v-bind="{ ...bindings, ...consumerScopeAttrs() }"
    >
      <slot :toasts="toasts" :dismiss="dismiss">
        <ToastStackItem
          v-for="entry in stack"
          :key="entry.key"
          :ref="(view) => setView(entry, view)"
          :leaving="entry.leaving"
          @gone="remove(entry)"
        >
          <slot name="toast" :toast="entry.toast" :dismiss="dismiss">
            <GhostToast :toast="entry.toast">
              <GhostToastTitle>{{ entry.toast.title }}</GhostToastTitle>
              <GhostToastDescription v-if="entry.toast.description">{{
                entry.toast.description
              }}</GhostToastDescription>
              <GhostToastAction v-if="entry.toast.action">{{
                entry.toast.action.label
              }}</GhostToastAction>
              <GhostToastClose>Dismiss</GhostToastClose>
            </GhostToast>
          </slot>
        </ToastStackItem>
      </slot>
    </component>
  </GhostPortal>
  <!-- Always in <body>: a new target for the region then never repeats a message,
       and an inert target never silences one. -->
  <GhostPortal to="body" :disabled="!props.portal">
    <div v-bind="politeBindings">
      <span v-if="politeAnnouncement.text" :key="politeAnnouncement.key">{{
        politeAnnouncement.text
      }}</span>
    </div>
    <div v-bind="assertiveBindings">
      <span
        v-if="assertiveAnnouncement.text"
        :key="assertiveAnnouncement.key"
        >{{ assertiveAnnouncement.text }}</span
      >
    </div>
  </GhostPortal>
</template>
