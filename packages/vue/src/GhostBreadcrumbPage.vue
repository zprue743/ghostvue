<script setup lang="ts">
import { computed, inject, mergeProps, useTemplateRef } from 'vue'

import {
  ghostBreadcrumbContextKey,
  resolveBreadcrumbHtmlElement,
  type GhostBreadcrumbPageElement,
  type GhostBreadcrumbPageExposed,
} from './ghost-breadcrumb'
import type { GhostHostAttributes } from './ghost-host-attributes'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the current page segment. */
      as?: GhostBreadcrumbPageElement
    } & /* @vue-ignore */ GhostHostAttributes<'span'>
  >(),
  {
    as: 'span',
  },
)

const context = inject(ghostBreadcrumbContextKey)
if (!context) {
  throw new Error('GhostBreadcrumbPage must be used inside GhostBreadcrumb')
}

const hostRef = useTemplateRef('host')
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value))

const pageAttrs = computed(() => ({
  class: 'ghost-breadcrumb-page',
  'data-part': 'page',
  'aria-current': 'page' as const,
}))

defineExpose<GhostBreadcrumbPageExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="mergeProps(pageAttrs, $attrs)">
    <slot />
  </component>
</template>
