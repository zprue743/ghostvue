<script setup lang="ts">
import { computed, mergeProps, provide, useTemplateRef } from 'vue'

import {
  ghostBreadcrumbContextKey,
  resolveBreadcrumbHtmlElement,
  type GhostBreadcrumbElement,
  type GhostBreadcrumbExposed,
} from './ghost-breadcrumb'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostBreadcrumb } from './use-ghost-breadcrumb'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the navigation landmark. */
      as?: GhostBreadcrumbElement
      /** Accessible name for the breadcrumb navigation. */
      ariaLabel?: string
    } & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    as: 'nav',
    ariaLabel: 'Breadcrumb',
  },
)

const { rootProps } = useGhostBreadcrumb({
  ariaLabel: () => props.ariaLabel,
})

defineSlots<{
  /**
   * Breadcrumb trail content, typically one `GhostBreadcrumbList` of items,
   * rendered inside the navigation landmark.
   */
  default?(): unknown
}>()

provide(ghostBreadcrumbContextKey, { present: true })

const hostRef = useTemplateRef('host')
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value))

defineExpose<GhostBreadcrumbExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="mergeProps({ ...rootProps }, $attrs)">
    <slot />
  </component>
</template>
