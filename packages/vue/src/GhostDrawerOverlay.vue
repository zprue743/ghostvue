<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { injectDialogPartsContext, useDialogOverlayPart } from './dialog-shared'
import {
  ghostDrawerContextKey,
  type GhostDrawerOverlayElement,
  type GhostDrawerOverlayExposed,
} from './ghost-drawer'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import GhostPortal from './GhostPortal.vue'

defineOptions({
  inheritAttrs: false,
})

withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the modal backdrop. */
      as?: GhostDrawerOverlayElement
      /** Teleport overlay through `GhostPortal` when `true`, or render inline when `false`. */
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
    portal: true,
    portalTo: undefined,
  },
)

const context = injectDialogPartsContext(
  ghostDrawerContextKey,
  'GhostDrawerOverlay',
  'GhostDrawer',
)
const hostRef = useTemplateRef('host')

const { attrs, isPresent, overlayAttrs, exposed } = useDialogOverlayPart(
  context,
  hostRef,
  { extraAttrs: () => ({ 'data-side': context.side.value }) },
)

defineExpose<GhostDrawerOverlayExposed>(exposed)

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
      :class="['ghost-drawer-overlay', attrs['class']]"
      v-bind="{ ...overlayAttrs, ...consumerScopeAttrs() }"
    >
      <slot />
    </component>
  </GhostPortal>
</template>
