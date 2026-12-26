<script setup lang="ts">
import { computed, mergeProps, provide, useTemplateRef } from 'vue'

import {
  ghostBreadcrumbContextKey,
  resolveBreadcrumbHtmlElement,
  type GhostBreadcrumbElement,
  type GhostBreadcrumbExposed,
  type GhostBreadcrumbMessages,
} from './ghost-breadcrumb'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostBreadcrumb } from './use-ghost-breadcrumb'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the navigation landmark. */
      as?: GhostBreadcrumbElement
      /** Accessible name for the breadcrumb navigation. Wins over `messages.label`. */
      ariaLabel?: string | undefined
      /** Built-in names of the breadcrumb and its parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. */
      messages?: Partial<GhostBreadcrumbMessages> | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    as: 'nav',
    ariaLabel: undefined,
    messages: undefined,
  },
)

const messages = useConfigMessages('breadcrumb', () => props.messages)
const { rootProps } = useGhostBreadcrumb({
  ariaLabel: () => props.ariaLabel ?? messages.value?.label,
})

defineSlots<{
  /**
   * Breadcrumb trail content, typically one `GhostBreadcrumbList` of items,
   * rendered inside the navigation landmark.
   */
  default?(): unknown
}>()

provide(ghostBreadcrumbContextKey, { messages })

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
