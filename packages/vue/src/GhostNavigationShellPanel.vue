<script setup lang="ts">
import {
  computed,
  inject,
  provide,
  useAttrs,
  useTemplateRef,
  watch,
  type Component,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { createDialogPartExposed } from './dialog-shared'
import { ghostDrawerContextKey } from './ghost-drawer'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  isNavigationClick,
  navigationShellContextKey,
  type GhostNavigationShellPanelExposed,
  type GhostNavigationShellPanelSlotProps,
} from './ghost-navigation-shell'
import type { GhostPortalTarget } from './ghost-portal'
import GhostDrawerClose from './GhostDrawerClose.vue'
import GhostDrawerContent from './GhostDrawerContent.vue'
import GhostDrawerOverlay from './GhostDrawerOverlay.vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Names the navigation landmark, and the dialog that holds it in the narrow layout. Wins over the shell's `messages.label`. */
      label?: string | undefined
      /** Text of the drawer's close button. Wins over the shell's `messages.close`. */
      closeLabel?: string | undefined
      /**
       * Element or component of the drawer's close button. A component needs
       * one root that can take focus and passes attributes and listeners on.
       * The themed shell then only places the button.
       */
      closeAs?: Component | string | undefined
      /**
       * Where the drawer is teleported. Unused by the rail. When not set, the
       * nearest `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'nav', 'label'>
  >(),
  {
    label: undefined,
    closeLabel: undefined,
    closeAs: 'button',
    portalTo: undefined,
  },
)

defineSlots<{
  default(props: GhostNavigationShellPanelSlotProps): unknown
  /** Content of the drawer's close button. Falls back to `closeLabel`, then `messages.close`. */
  close(): unknown
}>()

const shell = inject(navigationShellContextKey, null)
if (shell === null) {
  throw new Error(
    'GhostNavigationShellPanel must be used inside GhostNavigationShell',
  )
}
const { closeOnNavigate, drawer, layout, messages, panelElement } = shell

const name = computed(
  () => props.label ?? messages.value?.label ?? 'Main navigation',
)

// Provided here and not by the shell root, so a stray drawer part in the page
// still reports its missing root instead of closing the navigation.
provide(ghostDrawerContextKey, drawer)

const attrs = useAttrs()
const navRef = useTemplateRef<HTMLElement>('nav')

// The rail and the drawer both bind `nav`, and only one exists at a time.
watch(
  navRef,
  (element) => {
    panelElement.value = element
  },
  { flush: 'post' },
)

// Themed wrappers mark the panel with `data-themed`. The drawer is portaled out
// of the themed scope, so its own parts need the mark too.
const themedAttrs = computed(() =>
  'data-themed' in attrs ? { 'data-themed': '' } : {},
)

// Vue puts the consumer's scoped style id on neither the portaled drawer parts,
// which the consumer never wrote, nor the `nav`, which is slot content of
// another component. All of them are the consumer's to style.
const consumerScopeAttrs = useConsumerScopeAttrs()
const drawerPartAttrs = computed(() => ({
  ...themedAttrs.value,
  ...consumerScopeAttrs(),
}))

function onDrawerClick(event: MouseEvent): void {
  if (closeOnNavigate.value && isNavigationClick(event)) {
    drawer.close()
  }
}

defineExpose<GhostNavigationShellPanelExposed>(
  createDialogPartExposed(() => navRef.value),
)
</script>

<template>
  <nav
    v-if="layout !== 'narrow'"
    ref="nav"
    tabindex="-1"
    v-bind="{ ...attrs, ...consumerScopeAttrs() }"
    :aria-label="name"
    class="ghost-navigation-shell-panel"
    data-part="panel"
    data-shell-layout="wide"
  >
    <slot layout="wide" :close="drawer.close" />
  </nav>
  <template v-else>
    <GhostDrawerOverlay
      class="ghost-navigation-shell-overlay"
      :portal-to="portalTo"
      v-bind="drawerPartAttrs"
    />
    <GhostDrawerContent
      :aria-label="name"
      class="ghost-navigation-shell-drawer"
      :portal-to="portalTo"
      v-bind="drawerPartAttrs"
    >
      <GhostDrawerClose
        :as="closeAs"
        :data-custom="closeAs === 'button' ? undefined : ''"
        class="ghost-navigation-shell-close"
        v-bind="drawerPartAttrs"
      >
        <slot name="close">{{ closeLabel ?? messages?.close ?? 'Close' }}</slot>
      </GhostDrawerClose>
      <nav
        ref="nav"
        v-bind="{ ...attrs, ...consumerScopeAttrs() }"
        :aria-label="name"
        class="ghost-navigation-shell-panel"
        data-part="panel"
        data-shell-layout="narrow"
        @click="onDrawerClick"
      >
        <slot layout="narrow" :close="drawer.close" />
      </nav>
    </GhostDrawerContent>
  </template>
</template>
