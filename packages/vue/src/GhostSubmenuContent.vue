<script setup lang="ts">
import {
  computed,
  inject,
  provide,
  useTemplateRef,
  watch,
  watchPostEffect,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import GhostPortal from './GhostPortal.vue'
import { isImeComposing } from './is-ime-composing'
import { menuLevelKey, submenuKey } from './use-ghost-menu-branch'
import {
  focusFirstMenuItem,
  useGhostMenuLevelCollection,
} from './use-ghost-menu-collection'
import { useMenuFloating } from './use-menu-floating'
import { useMenuPresence } from './use-menu-presence'

const props = withDefaults(
  defineProps<
    {
      portal?: boolean
      /**
       * Teleport target when `portal` is `true`. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  { portal: false, portalTo: undefined },
)
defineSlots<{ default(): unknown }>()
defineOptions({ inheritAttrs: false })

const injected = inject(submenuKey)
if (!injected)
  throw new Error('GhostSubmenuContent must be used inside GhostSubmenu')
const submenu = injected
const { branch } = submenu
const { level } = branch
provide(menuLevelKey, level)

const host = useTemplateRef<HTMLElement>('surface')
const presence = useMenuPresence({
  open: level.visible,
  element: () => host.value,
  positioned: () => floating.isPositioned.value,
  replaced: () => level.parent?.activeChild() !== undefined,
})
const { presentElement, openElement: element } = presence
watch(element, submenu.setSurface, { flush: 'sync' })

const direction = computed(() => level.root.direction())
const floating = useMenuFloating(
  branch.trigger,
  presentElement,
  {
    placement: () => (direction.value === 'rtl' ? 'left-start' : 'right-start'),
    flip: true,
    // With no room on either side, the submenu covers its menu instead of
    // leaving the screen.
    shift: { crossAxis: true },
    // Fixed positioning takes an inline child out of a scrolling parent's clip.
    strategy: () =>
      !props.portal && level.parent?.clips.value ? 'fixed' : 'absolute',
  },
  () => level,
)
watchPostEffect(() => {
  const surface = element.value
  // Press can request focus after hover has already positioned the submenu.
  if (surface && floating.isPositioned.value) {
    submenu.focusOnEntry(surface, (target) => {
      level.root.active.value = level
      if (!focusFirstMenuItem(target)) target.focus({ preventScroll: true })
    })
  }
})

useGhostMenuLevelCollection(element, {
  active: () => level.root.active.value === level,
  onFocusIn() {
    level.root.active.value = level
  },
  onNavigate: level.dismissOnNavigate,
  onTab: level.root.tab,
})

const contentStyle = computed(() => ({
  position: floating.strategy.value,
  left: `${String(floating.x.value)}px`,
  top: `${String(floating.y.value)}px`,
  visibility: floating.isPositioned.value ? undefined : ('hidden' as const),
  ...presence.exitStyle.value,
}))

function handleKeydown(event: KeyboardEvent): void {
  const back = direction.value === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
  if (
    event.defaultPrevented ||
    isImeComposing(event) ||
    // Browser and system shortcuts, such as Alt+Left for back.
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
  )
    return
  const target = event.target
  if (
    !(target instanceof Element) ||
    target.closest('[data-ghost-menu-level]') !== element.value
  )
    return
  if (event.key === back) {
    event.preventDefault()
    submenu.close(true)
  } else if (level.root.adjacent) {
    event.preventDefault()
    level.root.adjacent(event.key)
  }
}

function onPointerEnter(event: PointerEvent): void {
  if (event.pointerType === 'mouse') submenu.keepHoveredBranch()
}

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="props.portalTo" :disabled="!props.portal">
    <div
      v-if="presence.isPresent.value"
      v-bind="{
        ...$attrs,
        ...consumerScopeAttrs(),
        ...presence.exitAttrs.value,
      }"
      :id="submenu.contentId()"
      ref="surface"
      role="menu"
      tabindex="-1"
      :dir="direction"
      :aria-labelledby="submenu.triggerId()"
      :style="contentStyle"
      data-ghost-menu-level
      data-part="sub-content"
      :data-state="presence.dataState.value"
      @keydown="handleKeydown"
      @pointerenter="onPointerEnter"
      @pointerleave="submenu.hoverOut($event, 'surface')"
    >
      <slot />
    </div>
  </GhostPortal>
</template>
