<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onUnmounted,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { getTabbableElements, isFocusable } from './get-tabbable-elements'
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
import type { GhostPortalTarget } from './ghost-portal'
import GhostPortal from './GhostPortal.vue'
import { useBranchDismissableLayer } from './use-dismissable-layer'
import { useFloating } from './use-floating'
import { useFocusScope } from './use-focus-scope'
import {
  branchSurfaces,
  eventMenuLevel,
  menuLevelKey,
  readMenuDirection,
  useGhostMenuLevel,
  type MenuLevel,
} from './use-ghost-menu-branch'
import {
  focusFirstMenuItem,
  focusLastMenuItem,
  useGhostMenuLevelCollection,
} from './use-ghost-menu-collection'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    as?: GhostDropdownMenuContentElement
    placement?: GhostDropdownMenuPlacement
    offset?: GhostDropdownMenuOffsetOptions | boolean | undefined
    flip?: boolean | GhostDropdownMenuFlipOptions
    shift?: boolean | GhostDropdownMenuShiftOptions
    strategy?: GhostDropdownMenuStrategy
    portal?: boolean
    portalTo?: GhostPortalTarget
  }>(),
  {
    as: 'div',
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: 'body',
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

const contentElement = computed(() =>
  context.isOpen.value ? resolveDropdownMenuHtmlElement(hostRef.value) : null,
)

const contentId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultContentId.value
})

watch(
  [() => context.isOpen.value, contentId],
  ([open, id]) => {
    if (open && id !== context.defaultContentId.value) {
      context.setContentId(id)
    } else {
      context.setContentId(null)
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  context.setContentId(null)
})

const floating = useFloating(
  () => context.triggerElement.value,
  contentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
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

function hasFocusableAncestor(target: EventTarget | null): boolean {
  let current: Element | null =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null
  while (
    current &&
    current !== document.body &&
    current !== document.documentElement
  ) {
    if (current instanceof HTMLElement && isFocusable(current)) {
      return true
    }
    current = current.parentElement
  }
  return false
}

const activeLevel = shallowRef<MenuLevel | null>(null)
const level = useGhostMenuLevel(
  null,
  {
    active: activeLevel,
    tab: closeOnTab,
    select: closeOnSelection,
    direction: () =>
      readMenuDirection(context.triggerElement.value ?? contentElement.value),
  },
  () => contentElement.value,
  () => context.isOpen.value,
)
provide(menuLevelKey, level)

function closeOnTab(event: KeyboardEvent): void {
  shouldRestoreFocus.value = false
  const trigger = context.triggerElement.value
  if (trigger && level.hasChildren()) {
    const surfaces = branchSurfaces(level)
    const stops = getTabbableElements(trigger.ownerDocument).filter(
      (stop) => !surfaces.some((surface) => surface.contains(stop)),
    )
    const triggerIndex = stops.indexOf(trigger)
    const next =
      triggerIndex >= 0
        ? stops[triggerIndex + (event.shiftKey ? -1 : 1)]
        : undefined
    if (next) {
      event.preventDefault()
      next.focus({ preventScroll: true })
    } else {
      trigger.focus({ preventScroll: true })
    }
  }
  context.close()
}

function closeOnSelection(): void {
  const focused = contentElement.value?.ownerDocument.activeElement
  if (
    level.hasChildren() &&
    focused instanceof HTMLElement &&
    focused !== focused.ownerDocument.body &&
    isFocusable(focused) &&
    !branchSurfaces(level).some((surface) => surface.contains(focused))
  ) {
    // An action can move focus to another control before its menu closes.
    shouldRestoreFocus.value = false
  }
  context.close()
}

watch(
  () => context.isOpen.value,
  (open) => {
    if (!open) activeLevel.value = null
  },
  { flush: 'sync' },
)

useBranchDismissableLayer(contentElement, {
  ignore: () => context.triggerElement.value,
  branches: () => branchSurfaces(level).slice(1),
  onPointerInside: (event) =>
    eventMenuLevel(level, event)?.dismissOutsideChild(event),
  onDismiss: (reason, event) => {
    if (reason === 'escape') {
      const targetLevel = eventMenuLevel(level, event)
      if (targetLevel?.parent) {
        event.preventDefault()
        targetLevel.parent.activeChild()?.requestClose(true)
        return
      }
    }
    const skipRestore =
      reason === 'outside-pointer' && hasFocusableAncestor(event.target)
    shouldRestoreFocus.value = !skipRestore
    const restoreTrigger = shouldRestoreFocus.value
    context.close()
    if (restoreTrigger) {
      // APG: Escape closes the menu and returns focus to the trigger even when
      // roving focus moved into portaled items before useFocusScope captured it.
      void nextTick(() => {
        if (!context.isOpen.value)
          context.triggerElement.value?.focus({ preventScroll: true })
      })
    }
    if (skipRestore) {
      void nextTick(() => {
        if (context.isOpen.value) {
          shouldRestoreFocus.value = true
        }
      })
    }
  },
})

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

useGhostMenuLevelCollection(contentElement, {
  active: () => activeLevel.value === null || activeLevel.value === level,
  onFocusIn() {
    activeLevel.value = level
  },
  onNavigate: level.dismissOnNavigate,
  onTab: closeOnTab,
})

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

  return {
    ...rest,
    id: contentId.value,
    role: attrs['role'] ?? 'menu',
    tabindex: attrs['tabindex'] ?? -1,
    'data-part': 'content',
    'data-ghost-menu-level': '',
    'data-state': context.isOpen.value ? 'open' : 'closed',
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
])

defineExpose<GhostDropdownMenuContentExposed>({
  get element() {
    return contentElement.value
  },
  focus(options?: FocusOptions) {
    contentElement.value?.focus(options)
  },
  blur() {
    contentElement.value?.blur()
  },
})
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portal">
    <component
      :is="as"
      v-if="context.isOpen.value"
      ref="host"
      :class="['ghost-dropdown-menu-content', attrs.class]"
      :style="contentStyle"
      v-bind="contentAttrs"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
