<script
  setup
  lang="ts"
  generic="TTarget extends GhostNavigationShellContentElement = 'div'"
>
import { inject, useTemplateRef } from 'vue'

import {
  createDialogPartExposed,
  resolveDialogHtmlElement,
} from './dialog-shared'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  navigationShellContextKey,
  type GhostNavigationShellContentElement,
  type GhostNavigationShellContentExposed,
} from './ghost-navigation-shell'

const { as = 'div' } = defineProps<
  {
    // `| GhostNavigationShellContentElement` keeps `h(Component, props)` and
    // `mount()` working, as on GhostDrawerTrigger.
    /** Tag name or component rendered for the page beside the rail. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostNavigationShellContentElement
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'div', 'as'>
>()

if (inject(navigationShellContextKey, null) === null) {
  throw new Error(
    'GhostNavigationShellContent must be used inside GhostNavigationShell',
  )
}

const hostRef = useTemplateRef('host')

defineExpose<GhostNavigationShellContentExposed>(
  createDialogPartExposed(() => resolveDialogHtmlElement(hostRef.value)),
)
</script>

<template>
  <component
    :is="as"
    ref="host"
    class="ghost-navigation-shell-content"
    data-part="content"
  >
    <slot />
  </component>
</template>
