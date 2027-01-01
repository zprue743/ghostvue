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

import { getTabbableElements, isFocusable } from './get-tabbable-elements'
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPopoverContextKey,
  resolvePopoverHtmlElement,
  type GhostPopoverContentElement,
  type GhostPopoverContentExposed,
  type GhostPopoverFlipOptions,
  type GhostPopoverOffsetOptions,
  type GhostPopoverPlacement,
  type GhostPopoverShiftOptions,
  type GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import {
  hasFocusableAncestor,
  keepFocusAfterPress,
} from './outside-press-focus'
import { useContentPartId } from './registration-owner'
import { revealInContainer } from './reveal-in-container'
import { useBranchDismissableLayer } from './use-dismissable-layer'
import { isLeavingTabSequence, useFocusScope } from './use-focus-scope'
import { useGhostPresence } from './use-ghost-presence'
import { useScrollableFloating } from './use-scrollable-floating'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the popover dialog surface. */
      as?: GhostPopoverContentElement
      /** Preferred placement relative to the trigger. */
      placement?: GhostPopoverPlacement
      /** Distance or axis offsets passed to `useFloating`. */
      offset?: GhostPopoverOffsetOptions | boolean | undefined
      /**
       * Flip to an opposite side when overflowing the viewport or boundary.
       * With `true`, it counts the last 8px before the edge as full.
       */
      flip?: boolean | GhostPopoverFlipOptions
      /**
       * Shift along the cross axis to keep the popover in view.
       * With `true`, it stays 8px away from the edge.
       */
      shift?: boolean | GhostPopoverShiftOptions
      /** CSS positioning strategy passed to `useFloating`. */
      strategy?: GhostPopoverStrategy
      /** Teleport content through `GhostPortal` when `true`, or render inline when `false`. */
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

const injected = inject(ghostPopoverContextKey)
if (!injected) {
  throw new Error('GhostPopoverContent must be used inside GhostPopover')
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

// Logical `isOpen` drives dismissal and focus, released immediately on
// close; presence only keeps the node mounted while its own exit motion runs.
// Closing before the first position resolved skips retention: the surface was
// still `visibility: hidden`, so there is nothing to animate out.
const presence = useGhostPresence({
  present: () => context.isOpen.value,
  element: () => resolvePopoverHtmlElement(hostRef.value),
  disabled: () => !isPositioned.value,
})

/** Mounted surface, live while `'open'` or `'exiting'`. */
const presentElement = computed(() =>
  presence.isPresent.value ? resolvePopoverHtmlElement(hostRef.value) : null,
)
/** Open-gated surface used by the interactive subsystems. */
const contentElement = computed(() =>
  context.isOpen.value ? presentElement.value : null,
)

const contentId = useContentPartId(context, () => context.isOpen.value)

// Bound to the mounted surface so coordinates, `data-placement` and scroll
// tracking persist through the exit instead of snapping to (0, 0).
const floating = useScrollableFloating(
  () => context.triggerElement.value,
  presentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
    property: '--ghost-popover-available-height',
  },
)

const shouldRestoreFocus = shallowRef(true)

watch(
  () => context.isOpen.value,
  (open) => {
    if (open) {
      shouldRestoreFocus.value = true
    }
  },
  { immediate: true },
)

/**
 * The content takes the place right after its trigger in the Tab order,
 * portaled or inline. Inline, that is the browser's own order; portaled, the
 * four edges are routed here (spec: Tab order amendment). Leaving with Tab
 * never closes the non-modal popover and restores nothing.
 */
function tabExit(
  backward: boolean,
  ignore: readonly HTMLElement[] = [],
): HTMLElement | null {
  const trigger = context.triggerElement.value
  const content = contentElement.value
  if (!trigger || !content) return null
  if (backward) {
    // A trigger disabled or hidden while the content stays open cannot take
    // focus; leave the key to the browser rather than swallow it.
    return isFocusable(trigger) ? trigger : null
  }
  // From the trigger's position: a widget that manages focus itself can take
  // the trigger out of the Tab order.
  return getTriggerTabNeighbor(trigger, false, [content, ...ignore], true)
}

function resolveTab(event: KeyboardEvent): HTMLElement | null {
  const trigger = context.triggerElement.value
  const content = contentElement.value
  if (!props.portal || !trigger || !content || !trigger.isConnected) {
    return null
  }
  const active = document.activeElement
  const backward = event.shiftKey
  const stops = getTabbableElements(content)
  if (active && content.contains(active)) {
    return isLeavingTabSequence(content, stops, active, backward)
      ? tabExit(backward)
      : null
  }
  if (active === trigger) {
    // Content with no stops is skipped, as inline: the browser default
    // reaches the stop after the trigger.
    return backward ? null : (stops[0] ?? null)
  }
  if (backward && active !== null && active === tabExit(false)) {
    return stops.at(-1) ?? trigger
  }
  return null
}

useBranchDismissableLayer(contentElement, {
  tab: { resolve: resolveTab, exit: tabExit },
  ignore: () => context.triggerElement.value,
  onDismiss: (reason, event) => {
    // Allow outside clicks on other focusable controls (or their child spans/SVGs)
    // to keep focus instead of pulling focus back to the trigger on close.
    const skipRestore =
      reason === 'outside-pointer' && hasFocusableAncestor(event.target)
    shouldRestoreFocus.value = !skipRestore
    context.close()
    if (reason === 'outside-pointer' && !skipRestore) {
      keepFocusAfterPress(() => context.isOpen.value)
    }
    if (skipRestore) {
      // Scope the suppression to this dismissal only so a controlled parent
      // that ignores `update:open` still restores focus on a later close.
      void nextTick(() => {
        if (context.isOpen.value) {
          shouldRestoreFocus.value = true
        }
      })
    }
  },
})

// Wait for positioning readiness (visibility: hidden removed) and post-mount
// portal placement before handing the element to useFocusScope. When no trigger
// anchor is registered, skip the positioning gate so standalone content still
// becomes visible and receives focus.
const isPositioned = computed(
  () => !context.triggerRegistered.value || floating.isPositioned.value,
)

const focusTarget = shallowRef<HTMLElement | null>(null)
let opener: Element | null = null
watch(
  [() => context.isOpen.value, contentElement, isPositioned],
  ([open, el, positioned]) => {
    if (!open || !el) {
      focusTarget.value = null
      return
    }
    if (positioned && focusTarget.value !== el) {
      opener = document.activeElement
      focusTarget.value = el
    }
  },
  { immediate: true, flush: 'post' },
)

useFocusScope(focusTarget, {
  trapped: false,
  autoFocus: () => !context.openedAtMount.value,
  restoreFocus: shouldRestoreFocus,
  // Reached with the opener gone when the app replaced the trigger meanwhile.
  returnFocus: () =>
    opener?.isConnected ? null : context.triggerElement.value,
})

// The first control of a long popover can be below the part that shows. `post`,
// so focus on open has run.
watch(
  focusTarget,
  (content) => {
    const control = content?.querySelector<HTMLElement>(':focus')
    if (content && control) revealInContainer(control, content, 'nearest')
  },
  { flush: 'post' },
)

const hasExplicitLabel = computed(
  () =>
    attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined,
)

const portalDirection = usePortalDirection(props)
const contentAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'class' &&
      key !== 'style' &&
      key !== 'role' &&
      key !== 'tabindex'
    ) {
      rest[key] = value
    }
  }

  const result: Record<string, unknown> = {
    ...rest,
    ...portalDirection(),
    id: contentId.value,
    role: attrs['role'] ?? 'dialog',
    // Not before focus on open has run: it would take the content for its first
    // control.
    tabindex:
      attrs['tabindex'] ??
      (floating.isScrollable.value && focusTarget.value ? 0 : -1),
    'data-part': 'content',
    'data-state': presence.dataState.value,
  }

  if (!hasExplicitLabel.value && context.triggerRegistered.value) {
    result['aria-labelledby'] = context.triggerId.value
  }

  if (presence.isExiting.value) {
    // Out of the accessibility tree and unfocusable while it fades; a
    // consumer `inert` is passed through above and returns on reopen.
    result['inert'] = true
  }

  return result
})

const contentStyle = computed(() => [
  {
    position: floating.strategy.value,
    left: `${String(floating.x.value)}px`,
    top: `${String(floating.y.value)}px`,
    ...(isPositioned.value ? {} : { visibility: 'hidden' as const }),
  },
  attrs.style,
  // After consumer style: a departing surface never intercepts clicks meant
  // for the controls it still covers mid-fade.
  presence.isExiting.value ? { pointerEvents: 'none' as const } : undefined,
])

defineExpose<GhostPopoverContentExposed>({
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
      :class="['ghost-popover-content', attrs.class]"
      :style="contentStyle"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
