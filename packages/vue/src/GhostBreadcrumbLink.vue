<script
  setup
  lang="ts"
  generic="TTarget extends GhostBreadcrumbLinkElement = 'a'"
>
import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue'

import {
  ghostBreadcrumbContextKey,
  resolveBreadcrumbHtmlElement,
  type GhostBreadcrumbLinkElement,
  type GhostBreadcrumbLinkExposed,
} from './ghost-breadcrumb'
import { useConfigField } from './ghost-config-provider'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { plainLinkHost, resolvePlainLink } from './plain-link'

defineOptions({ inheritAttrs: false })

// Destructured rather than `withDefaults`, which cannot resolve the declared
// keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const {
  // No default on purpose: a config provider may decide.
  as,
} = defineProps<
  {
    // `| GhostBreadcrumbLinkElement` keeps `h(Component, props)` and
    // `mount()` working: relating this generic SFC to a non-generic function
    // type can infer a single member of the constraint, which then rejects
    // the props.
    /**
     * Tag name or component rendered for the ancestor segment. When not set,
     * `resolveLink` of the nearest `GhostConfigProvider` decides, then `'a'`.
     */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents, vue/require-default-prop -- see above
    as?: TTarget | GhostBreadcrumbLinkElement | undefined
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'a', 'as'>
>()

const context = inject(ghostBreadcrumbContextKey)
if (!context) {
  throw new Error('GhostBreadcrumbLink must be used inside GhostBreadcrumb')
}

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value))

const linkAttrs = {
  class: 'ghost-breadcrumb-link',
  'data-part': 'link',
}

const resolveLink = useConfigField('resolveLink')

const routed = computed(() => {
  const resolved =
    as === undefined ? resolvePlainLink(attrs, resolveLink.value) : undefined
  return resolved && plainLinkHost(attrs, resolved)
})

defineExpose<GhostBreadcrumbLinkExposed>({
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
  <component
    :is="routed?.as ?? as ?? 'a'"
    ref="host"
    v-bind="mergeProps(routed?.attrs ?? $attrs, linkAttrs)"
  >
    <slot />
  </component>
</template>
