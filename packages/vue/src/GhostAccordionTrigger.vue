<script
  setup
  lang="ts"
  generic="TTarget extends GhostAccordionTriggerElement = 'button'"
>
import { computed, inject, useTemplateRef } from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import {
  ghostAccordionContextKey,
  ghostAccordionItemContextKey,
  type GhostAccordionTriggerElement,
  type GhostAccordionTriggerExposed,
} from './ghost-accordion'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import type { GhostCollapsibleTriggerExposed } from './ghost-collapsible'
import type { GhostAsAttributes } from './ghost-host-attributes'

defineOptions({
  inheritAttrs: false,
})

// Destructure defaults rather than `withDefaults`, which cannot resolve the
// declared keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const { as = 'button' } = defineProps<
  {
    // `| GhostAccordionTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    /** Tag name or component forwarded to the inner disclosure trigger. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostAccordionTriggerElement
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as'>
>()

const accordionContext = inject(ghostAccordionContextKey)
if (!accordionContext) {
  throw new Error('GhostAccordionTrigger must be used inside GhostAccordion')
}

const itemContext = inject(ghostAccordionItemContextKey)
if (!itemContext) {
  throw new Error(
    'GhostAccordionTrigger must be used inside GhostAccordionItem',
  )
}

// The heading is the root, so Vue gives the consumer's `<style scoped>` id
// only to it, while `class` lands on the button inside. Copying the id onto
// the button lets a scoped rule on that class match, as the content parts do.
// The heading keeps its own copy: removing it would change existing markup.
const consumerScopeAttrs = useConsumerScopeAttrs()

const innerRef = useTemplateRef<GhostCollapsibleTriggerExposed>('inner')

const headingTag = computed(
  () => `h${String(accordionContext.headingLevel.value)}`,
)

const expansionLocked = computed(
  () =>
    accordionContext.type.value === 'single' &&
    !accordionContext.collapsible.value &&
    accordionContext.isItemOpen(itemContext.value) &&
    !itemContext.disabled.value &&
    !accordionContext.disabled.value,
)

const lockedTriggerAttrs = computed(() =>
  expansionLocked.value ? { 'aria-disabled': 'true' as const } : {},
)

defineExpose<GhostAccordionTriggerExposed>({
  get element() {
    return innerRef.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    innerRef.value?.focus(options)
  },
  blur() {
    innerRef.value?.blur()
  },
})
</script>

<template>
  <component :is="headingTag" class="ghost-accordion-header" data-part="header">
    <GhostCollapsibleTrigger
      ref="inner"
      v-bind="{ ...$attrs, ...consumerScopeAttrs(), ...lockedTriggerAttrs }"
      :as="as"
    >
      <slot />
    </GhostCollapsibleTrigger>
  </component>
</template>
