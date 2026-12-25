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

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostMenubarContextKey,
  ghostMenubarMenuContextKey,
  resolveMenubarHtmlElement,
  type GhostMenubarContentElement,
  type GhostMenubarContentExposed,
  type GhostMenubarFlipOptions,
  type GhostMenubarOffsetOptions,
  type GhostMenubarPlacement,
  type GhostMenubarShiftOptions,
  type GhostMenubarStrategy,
} from './ghost-menubar'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import { isImeComposing } from './is-ime-composing'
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
      as?: GhostMenubarContentElement
      placement?: GhostMenubarPlacement
      offset?: GhostMenubarOffsetOptions | boolean | undefined
      flip?: boolean | GhostMenubarFlipOptions
      shift?: boolean | GhostMenubarShiftOptions
      strategy?: GhostMenubarStrategy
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
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)

const injected = inject(ghostMenubarMenuContextKey)
if (!injected) {
  throw new Error('GhostMenubarContent must be used inside GhostMenubarMenu')
}
const context = injected

const menubarContext = inject(ghostMenubarContextKey)
if (!menubarContext) {
  throw new Error('GhostMenubarContent must be used inside GhostMenubar')
}
const menubar = menubarContext

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const presence = useMenuPresence({
  open: () => context.isOpen.value,
  element: () => resolveMenubarHtmlElement(hostRef.value),
  positioned: () => isPositioned.value,
  replaced: menubar.hasOpenMenu,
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

const { level, shouldRestoreFocus } = useGhostMenuRoot(
  context,
  contentElement,
  menubar.openAdjacentMenu,
)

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

function handleKeydown(event: KeyboardEvent): void {
  // Child triggers handle forward first, and inline child surfaces own their arrows.
  if (
    event.defaultPrevented ||
    isImeComposing(event) ||
    // Browser and system shortcuts, such as Alt+Left for back.
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
    !(event.target instanceof Element) ||
    event.target.closest('[data-ghost-menu-level]') !== contentElement.value
  )
    return
  event.preventDefault()
  level.root.adjacent?.(event.key)
}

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

defineExpose<GhostMenubarContentExposed>({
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
      :class="['ghost-menubar-content', attrs.class]"
      :style="contentStyle"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
      @keydown="handleKeydown"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
