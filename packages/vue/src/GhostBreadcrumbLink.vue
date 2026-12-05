<script
  setup
  lang="ts"
  generic="TTarget extends GhostBreadcrumbLinkElement = 'a'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import {
  ghostBreadcrumbContextKey,
  resolveBreadcrumbHtmlElement,
  type GhostBreadcrumbLinkElement,
  type GhostBreadcrumbLinkExposed,
} from './ghost-breadcrumb'
import type { GhostAsAttributes } from './ghost-host-attributes'

defineOptions({ inheritAttrs: false })

// A destructure default rather than `withDefaults`, which cannot resolve the
// declared keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const { as = 'a' } = defineProps<
  {
    // `| GhostBreadcrumbLinkElement` keeps `h(Component, props)` and
    // `mount()` working: relating this generic SFC to a non-generic function
    // type can infer a single member of the constraint, which then rejects
    // the props.
    /** Tag name or component rendered for the ancestor segment. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostBreadcrumbLinkElement
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'a', 'as'>
>()

const context = inject(ghostBreadcrumbContextKey)
if (!context) {
  throw new Error('GhostBreadcrumbLink must be used inside GhostBreadcrumb')
}

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value))

const linkAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  return {
    ...rest,
    class: 'ghost-breadcrumb-link',
    'data-part': 'link',
  }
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
  <component :is="as" ref="host" v-bind="linkAttrs">
    <slot />
  </component>
</template>
