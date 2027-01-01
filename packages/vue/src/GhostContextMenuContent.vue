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
  createContextMenuVirtualReference,
  ghostContextMenuContextKey,
  ghostContextMenuFocusStateKey,
  resolveContextMenuHtmlElement,
  type GhostContextMenuContentElement,
  type GhostContextMenuContentExposed,
  type GhostContextMenuFlipOptions,
  type GhostContextMenuOffsetOptions,
  type GhostContextMenuPlacement,
  type GhostContextMenuShiftOptions,
  type GhostContextMenuStrategy,
} from './ghost-context-menu'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import { isFocusable } from './get-tabbable-elements'
import { POPUP_EDGE } from './popup-position'
import { useContentPartId } from './registration-owner'
import { useFocusScope } from './use-focus-scope'
import { useGhostMenuRoot } from './use-ghost-menu-root'
import { focusFirstMenuItem } from './use-ghost-menu-collection'
import { useMenuFloating } from './use-menu-floating'
import { useMenuPresence } from './use-menu-presence'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      as?: GhostContextMenuContentElement
      placement?: GhostContextMenuPlacement
      offset?: GhostContextMenuOffsetOptions | boolean | undefined
      flip?: boolean | GhostContextMenuFlipOptions
      shift?: boolean | GhostContextMenuShiftOptions
      strategy?: GhostContextMenuStrategy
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
    strategy: 'fixed',
    portal: true,
    portalTo: undefined,
  },
)

const injected = inject(ghostContextMenuContextKey)
if (!injected) {
  throw new Error(
    'GhostContextMenuContent must be used inside GhostContextMenu',
  )
}
const context = injected
const focusState = inject(ghostContextMenuFocusStateKey, null)
const isDescendant = computed(
  () => focusState?.focusTarget.value === 'descendant',
)

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const presence = useMenuPresence({
  open: () => context.isOpen.value,
  element: () => resolveContextMenuHtmlElement(hostRef.value),
  positioned: () => floating.isPositioned.value,
})
const { presentElement, openElement: contentElement } = presence

const contentId = useContentPartId(context, () => context.isOpen.value)

// At the edge the menu hangs from a point `POPUP_EDGE` further in. That moves it
// away from the pointer and never under it, where a release chooses an item.
const awayFromEdge = createContextMenuVirtualReference(() => {
  const { x, y } = context.pointerPosition.value
  const inside = (value: number, size: number) =>
    Math.max(POPUP_EDGE, Math.min(value, size - POPUP_EDGE))
  return { x: inside(x, window.innerWidth), y: inside(y, window.innerHeight) }
})

const floating = useMenuFloating(
  () => (props.shift === true ? awayFromEdge : context.virtualReference.value),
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

// In descendant mode (composite trigger amendment) the menu is for an element
// inside the trigger, such as a listbox option: focus returns there, Tab is
// measured from there. The trigger is not exempt from outside-pointer dismissal
// in either mode: a primary press on it closes the menu, and a secondary press
// closes it before `contextmenu` reopens it at the new point.
const menuHost = {
  isOpen: context.isOpen,
  close: context.close,
  triggerElement: computed(() =>
    isDescendant.value
      ? (focusState?.restoreTarget.value ?? null)
      : context.triggerElement.value,
  ),
  dismissIgnore: () => null,
  restoreFocus: () => {
    if (isDescendant.value) {
      restoreDescendantFocus()
    } else {
      context.triggerElement.value?.focus({ preventScroll: true })
    }
  },
}

/**
 * Descendant mode: focus returns to the element the menu was opened for only
 * while it is still a usable target. A target that was removed, or that
 * became disabled while the menu was open (an `aria-disabled` option, or one
 * inside a disabled listbox, keeps a `tabindex` and so still counts as
 * focusable), hands restoration to the composite, which focuses its current
 * tab stop.
 */
function restoreDescendantFocus(): void {
  const target = focusState?.restoreTarget.value
  if (
    target?.isConnected &&
    isFocusable(target) &&
    !target.closest('[aria-disabled="true"]')
  ) {
    target.focus({ preventScroll: true })
    return
  }
  focusState?.restoreDescendant.value?.()
}

const { level, shouldRestoreFocus } = useGhostMenuRoot(menuHost, contentElement)

watch(context.pointerPosition, () => {
  if (context.isOpen.value) {
    void floating.update()
    if (contentElement.value) {
      // Invoking the context menu again starts over at the new pointer anchor.
      // The press may have focused the trigger without unmounting the content.
      level.cancelChildRequests()
      level.activeChild()?.requestClose()
      void nextTick(() => {
        if (contentElement.value && !level.activeChild())
          focusFirstMenuItem(contentElement.value)
      })
    }
  }
})

const focusTarget = shallowRef<HTMLElement | null>(null)
watch(
  [
    () => context.isOpen.value,
    contentElement,
    () => floating.isPositioned.value,
  ],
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
  [focusTarget, () => floating.isPositioned.value],
  ([el, positioned]) => {
    if (!el || !positioned) {
      return
    }
    void nextTick(() => {
      if (!context.isOpen.value || focusTarget.value !== el) {
        return
      }
      focusFirstMenuItem(el)
    })
  },
  { flush: 'post' },
)

useFocusScope(focusTarget, {
  trapped: false,
  autoFocus: false,
  // Descendant mode restores through restoreDescendantFocus below, which
  // validates the target first.
  restoreFocus: () => shouldRestoreFocus.value && !isDescendant.value,
})

// Descendant mode: restore after the DOM update, so a removing action (for
// example a Delete item) has taken effect before the target is checked.
watch(
  () => context.isOpen.value,
  (open) => {
    if (open || !isDescendant.value || !focusState) {
      return
    }
    void nextTick(() => {
      if (context.isOpen.value) {
        return
      }
      if (shouldRestoreFocus.value) {
        restoreDescendantFocus()
        return
      }
      // An outside pointer on a focusable-looking target skips restoration,
      // but a target that refuses pointer focus (a disabled listbox option
      // prevents its mousedown) leaves focus on the removed menu, which
      // falls to <body>. Check after the pointer's default actions have run
      // and restore in that case only.
      setTimeout(() => {
        const active = document.activeElement
        if (
          !context.isOpen.value &&
          (active === null || active === document.body)
        ) {
          restoreDescendantFocus()
        }
      }, 0)
    })
  },
  { flush: 'post' },
)

const portalDirection = usePortalDirection(props)
const contentAttrs = computed(() => {
  return {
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
    ...(floating.isPositioned.value ? {} : { visibility: 'hidden' as const }),
  },
  attrs.style,
  presence.exitStyle.value,
])

defineExpose<GhostContextMenuContentExposed>({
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
      :class="['ghost-context-menu-content', attrs.class]"
      :style="contentStyle"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
