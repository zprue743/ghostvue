<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onUnmounted,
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
import GhostPortal from './GhostPortal.vue'
import { useFocusScope } from './use-focus-scope'
import { useGhostMenuRoot } from './use-ghost-menu-root'
import {
  focusFirstMenuItem,
  focusLastMenuItem,
} from './use-ghost-menu-collection'
import { useMenuFloating } from './use-menu-floating'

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
      portalTo?: GhostPortalTarget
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

const floating = useMenuFloating(
  () => context.triggerElement.value,
  contentElement,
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
    // A menu needs a name; its trigger is the default unless the consumer
    // labels the content.
    'aria-labelledby':
      attrs['aria-label'] === undefined && context.triggerRegistered.value
        ? context.triggerId.value
        : undefined,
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

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portal">
    <component
      :is="as"
      v-if="context.isOpen.value"
      ref="host"
      :class="['ghost-dropdown-menu-content', attrs.class]"
      :style="contentStyle"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
