<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import { injectDialogPartsContext, useDialogContentPart } from './dialog-shared'
import { useConfigField, usePortalDirection } from './ghost-config-provider'
import {
  ghostDrawerContextKey,
  resolveDrawerDir,
  type GhostDrawerContentElement,
  type GhostDrawerContentExposed,
  type GhostDrawerContentRole,
  type GhostDrawerDirection,
  type GhostDrawerSide,
} from './ghost-drawer'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import GhostPortal from './GhostPortal.vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the drawer surface. */
      as?: GhostDrawerContentElement
      /** Overrides the root `side` when provided. */
      side?: GhostDrawerSide | undefined
      /** Overrides the root `dir` when provided. */
      dir?: GhostDrawerDirection | undefined
      /** Semantic ARIA role for the drawer surface (`'dialog'` or `'alertdialog'`). */
      role?: GhostDrawerContentRole
      /** Dismisses the topmost open layer on `Escape`. */
      closeOnEscape?: boolean
      /** Dismisses the drawer on outside pointerdown (`true` for `'dialog'`, `false` for `'alertdialog'` by default). */
      closeOnOutsideClick?: boolean | undefined
      /** Teleport content through `GhostPortal` when `true`, or render inline when `false`. */
      portal?: boolean
      /**
       * Teleport target when `portal` is `true`. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
      /** Gates the first focus-scope activation of each opening; once active, the scope stays active until close. */
      focusReady?: boolean
      /** Resolves the preferred initial focus target; invalid or `null` keeps the default autofocus fallback. */
      initialFocus?: (() => HTMLElement | null) | undefined
      /** Resolves the preferred close focus target; invalid or `null` keeps the saved opener. */
      returnFocus?: (() => HTMLElement | null) | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'dir' | 'role'>
  >(),
  {
    as: 'div',
    side: undefined,
    dir: undefined,
    role: 'dialog',
    closeOnEscape: true,
    closeOnOutsideClick: undefined,
    portal: true,
    portalTo: undefined,
    focusReady: true,
    initialFocus: undefined,
    returnFocus: undefined,
  },
)

const context = injectDialogPartsContext(
  ghostDrawerContextKey,
  'GhostDrawerContent',
  'GhostDrawer',
)
const hostRef = useTemplateRef('host')

watch(
  () => props.side,
  (side) => {
    context.setContentSide(side ?? null)
  },
  { immediate: true },
)

const configuredDir = useConfigField('dir')
const portalDirection = usePortalDirection(props)
// A provider's direction counts as requested once the drawer leaves its place;
// inline, the DOM around it decides after mount.
const explicitDir = computed(
  () => props.dir ?? context.dir.value ?? portalDirection().dir,
)

// Server render and the first client render agree on the requested direction
// or the provider's, else `ltr` (no DOM reads during setup), so hydration never
// mismatches. The DOM-based resolution below runs after mount.
const initialDir = (): GhostDrawerDirection =>
  explicitDir.value ?? configuredDir.value ?? 'ltr'
const resolvedDir = shallowRef(initialDir())

// Focus scope, dismissable layer, scroll lock, inert isolation, ARIA linking,
// and GHOST002/GHOST003 diagnostics are shared with GhostDialogContent.
const { attrs, presentElement, isPresent, contentAttrs, exposed } =
  useDialogContentPart(context, props, hostRef, {
    extraAttrs: () => {
      const hooks: Record<string, unknown> = {
        'data-side': context.side.value,
        'data-dir': resolvedDir.value,
      }
      // A portaled `position: fixed` surface inherits direction from <body>,
      // not from the subtree around the trigger. Mirror the resolved direction
      // onto the host so interior flow matches the edge it is anchored to.
      // `dir="ltr"` is only written when requested explicitly so ordinary LTR
      // drawers keep inheriting from the document.
      if (resolvedDir.value === 'rtl' || explicitDir.value !== undefined) {
        hooks['dir'] = resolvedDir.value
      }
      return hooks
    },
  })

const portalTo = useConfigField('portalTo', () => props.portalTo)

let active = true
let mounted = false
onMounted(() => {
  mounted = true
  refreshDir()
})
onUnmounted(() => {
  active = false
  context.setContentSide(null)
})

// Resolve against the mounted surface (live through the exit) so the exit
// slide never flips edge when the open-gated element clears at close.
function refreshDir(): void {
  resolvedDir.value = mounted
    ? resolveDrawerDir({
        dir: explicitDir.value,
        contentElement: presentElement.value,
        triggerElement: context.triggerElement.value,
      })
    : initialDir()
}

watch(
  [
    explicitDir,
    presentElement,
    () => context.triggerElement.value,
    () => props.portal,
    portalTo,
  ],
  () => {
    refreshDir()
    // GhostPortal may move an open-at-mount surface on the next tick; resolve
    // again from its final location.
    void nextTick(() => {
      if (active) {
        refreshDir()
      }
    })
  },
  { immediate: true, flush: 'post' },
)

defineExpose<GhostDrawerContentExposed>(exposed)

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portal">
    <component
      :is="as"
      v-if="isPresent"
      ref="host"
      :class="['ghost-drawer-content', attrs['class']]"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
