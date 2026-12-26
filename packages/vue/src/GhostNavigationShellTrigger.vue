<script
  setup
  lang="ts"
  generic="TTarget extends GhostNavigationShellTriggerElement = 'button'"
>
import { computed, inject, useTemplateRef } from 'vue'

import { useDialogTriggerPart } from './dialog-shared'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  navigationShellContextKey,
  type GhostNavigationShellTriggerElement,
  type GhostNavigationShellTriggerExposed,
} from './ghost-navigation-shell'

defineOptions({
  inheritAttrs: false,
})

// Destructure defaults rather than `withDefaults`, which cannot resolve the
// declared keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const {
  as = 'button',
  // Vue already casts an absent Boolean prop to `false`; the default keeps it
  // in the manifest and docs API table.
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
  disabled = false,
} = defineProps<
  {
    // `| GhostNavigationShellTriggerElement` keeps `h(Component, props)` and
    // `mount()` working, as on GhostDrawerTrigger.
    /** Tag name or component rendered for the menu button. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostNavigationShellTriggerElement
    /** Prevents opening the drawer. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as' | 'disabled'>
>()

const shell = inject(navigationShellContextKey, null)
if (shell === null) {
  throw new Error(
    'GhostNavigationShellTrigger must be used inside GhostNavigationShell',
  )
}
const { drawer, layout, messages } = shell

const hostRef = useTemplateRef('host')
const isRendered = computed(() => layout.value !== 'wide')

const { triggerAttrs, onClick, onKeydown, exposed } = useDialogTriggerPart(
  drawer,
  {
    get as() {
      return as
    },
    get disabled() {
      return disabled
    },
  },
  hostRef,
  { extraAttrs: () => ({ 'data-side': drawer.side.value }) },
)

defineExpose<GhostNavigationShellTriggerExposed>(exposed)
</script>

<template>
  <component
    :is="as"
    v-if="isRendered"
    ref="host"
    class="ghost-navigation-shell-trigger"
    v-bind="triggerAttrs"
    @click="onClick"
    @keydown="onKeydown"
  >
    <slot>{{ messages?.menu ?? 'Menu' }}</slot>
  </component>
</template>
