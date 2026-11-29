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
  ghostContextMenuContextKey,
  resolveContextMenuHtmlElement,
  type GhostContextMenuContentElement,
  type GhostContextMenuContentExposed,
  type GhostContextMenuFlipOptions,
  type GhostContextMenuOffsetOptions,
  type GhostContextMenuPlacement,
  type GhostContextMenuShiftOptions,
  type GhostContextMenuStrategy,
} from './ghost-context-menu'
import type { GhostPortalTarget } from './ghost-portal'
import GhostPortal from './GhostPortal.vue'
import { useFloating } from './use-floating'
import { useFocusScope } from './use-focus-scope'
import { useGhostMenuRoot } from './use-ghost-menu-root'
import { focusFirstMenuItem } from './use-ghost-menu-collection'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    as?: GhostContextMenuContentElement
    placement?: GhostContextMenuPlacement
    offset?: GhostContextMenuOffsetOptions | boolean | undefined
    flip?: boolean | GhostContextMenuFlipOptions
    shift?: boolean | GhostContextMenuShiftOptions
    strategy?: GhostContextMenuStrategy
    portal?: boolean
    portalTo?: GhostPortalTarget
  }>(),
  {
    as: 'div',
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'fixed',
    portal: true,
    portalTo: 'body',
  },
)

const injected = inject(ghostContextMenuContextKey)
if (!injected) {
  throw new Error(
    'GhostContextMenuContent must be used inside GhostContextMenu',
  )
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const contentElement = computed(() =>
  context.isOpen.value ? resolveContextMenuHtmlElement(hostRef.value) : null,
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
  () => context.virtualReference.value,
  contentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
)

const { level, shouldRestoreFocus } = useGhostMenuRoot(context, contentElement)

watch(context.pointerPosition, () => {
  if (context.isOpen.value) {
    void floating.update()
    if (contentElement.value && level.hasChildren()) {
      // Invoking the context menu again starts at the new pointer anchor.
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
    ...(floating.isPositioned.value ? {} : { visibility: 'hidden' as const }),
  },
  attrs.style,
])

defineExpose<GhostContextMenuContentExposed>({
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
      :class="['ghost-context-menu-content', attrs.class]"
      :style="contentStyle"
      v-bind="contentAttrs"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
