<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostDropdownMenuContextKey,
  resolveDropdownMenuHtmlElement,
  type GhostDropdownMenuContentElement,
  type GhostDropdownMenuContentExposed,
  type GhostDropdownMenuFlipOptions,
  type GhostDropdownMenuOffsetOptions,
  type GhostDropdownMenuPlacement,
  type GhostDropdownMenuShiftOptions,
  type GhostDropdownMenuStrategy,
} from './ghost-dropdown-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import { useContentPartId } from './registration-owner'
import { useFocusScope } from './use-focus-scope'
import { useGhostMenuRoot } from './use-ghost-menu-root'
import {
  focusFirstMenuItem,
  focusLastMenuItem,
} from './use-ghost-menu-collection'
import { useMenuFloating } from './use-menu-floating'
import { useMenuPresence } from './use-menu-presence'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostDropdownMenuContentElement
      placement?: GhostDropdownMenuPlacement
      offset?: GhostDropdownMenuOffsetOptions | boolean | undefined
      flip?: boolean | GhostDropdownMenuFlipOptions
      shift?: boolean | GhostDropdownMenuShiftOptions
      strategy?: GhostDropdownMenuStrategy
      portal?: boolean
      /**
       * Teleport target when `portal` is `true`. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)

const injected = inject(ghostDropdownMenuContextKey)
if (!injected) {
  throw new Error(
    'GhostDropdownMenuContent must be used inside GhostDropdownMenu',
  )
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const presence = useMenuPresence({
  open: () => context.isOpen.value,
  element: () => resolveDropdownMenuHtmlElement(hostRef.value),
  positioned: () => isPositioned.value,
})
const { presentElement, openElement: contentElement } = presence

const contentId = useContentPartId(context, () => context.isOpen.value)

const floating = useMenuFloating(
  () => context.triggerElement.value,
  presentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  () => level,
)

const { level, shouldRestoreFocus } = useGhostMenuRoot(context, contentElement)

const isPositioned = computed(
  () => !context.triggerRegistered.value || floating.isPositioned.value,
)

const focusTarget = shallowRef<HTMLElement | null>(null)
watch(
  [() => context.isOpen.value, contentElement, isPositioned],
  ([open, el, positioned]) => {
    if (!open || !el) {
      focusTarget.value = null
      return
    }
    if (positioned && focusTarget.value !== el) {
      focusTarget.value = el
    }
  },
  { immediate: true, flush: 'post' },
)

watch(
  [focusTarget, isPositioned, () => context.focusLastOnOpen.value],
  ([el, positioned]) => {
    if (!el || !positioned) {
      return
    }
    // Defer so `useFocusScope` records the trigger as `previouslyFocused` first.
    void nextTick(() => {
      if (!context.isOpen.value || focusTarget.value !== el) {
        return
      }
      const focusLast = context.focusLastOnOpen.value
      if (focusLast) {
        focusLastMenuItem(el)
      } else {
        focusFirstMenuItem(el)
      }
    })
  },
  { flush: 'post' },
)

useFocusScope(focusTarget, {
  trapped: false,
  autoFocus: false,
  restoreFocus: shouldRestoreFocus,
})

const portalDirection = usePortalDirection(props)
const contentAttrs = computed(() => {
  return {
    // A menu needs a name; its trigger is the default unless the consumer
    // labels the content.
    'aria-labelledby':
      attrs['aria-label'] === undefined && context.triggerRegistered.value
        ? context.triggerId.value
        : undefined,
    ...attrs,
    ...portalDirection(),
    // The template merges these two.
    class: undefined,
    style: undefined,
    id: contentId.value,
    role: attrs['role'] ?? 'menu',
    tabindex: attrs['tabindex'] ?? -1,
    'data-part': 'content',
    'data-ghost-menu-level': '',
    'data-state': presence.dataState.value,
    ...presence.exitAttrs.value,
  }
})

const contentStyle = computed(() => [
  {
    position: floating.strategy.value,
    left: `${String(floating.x.value)}px`,
    top: `${String(floating.y.value)}px`,
    ...(isPositioned.value ? {} : { visibility: 'hidden' as const }),
  },
  attrs.style,
  presence.exitStyle.value,
])

defineExpose<GhostDropdownMenuContentExposed>({
  get element() {
    return presentElement.value
  },
  focus(options?: FocusOptions) {
    presentElement.value?.focus(options)
  },
  blur() {
    presentElement.value?.blur()
  },
})

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portal">
    <component
      :is="as"
      v-if="presence.isPresent.value"
      ref="host"
      :class="['ghost-dropdown-menu-content', attrs.class]"
      :style="contentStyle"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
