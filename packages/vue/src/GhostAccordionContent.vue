<script setup lang="ts">
import { inject, useTemplateRef } from 'vue'

import {
  ghostAccordionItemContextKey,
  type GhostAccordionContentElement,
  type GhostAccordionContentExposed,
} from './ghost-accordion'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import type { GhostCollapsibleContentExposed } from './ghost-collapsible'
import type { GhostHostAttributes } from './ghost-host-attributes'

defineOptions({
  inheritAttrs: false,
})

// Only the presence of the item context is required here; GhostCollapsibleContent
// reads the open state from the collapsible context the item provides.
if (!inject(ghostAccordionItemContextKey)) {
  throw new Error(
    'GhostAccordionContent must be used inside GhostAccordionItem',
  )
}

withDefaults(
  defineProps<
    {
      /** Tag name or component forwarded to the inner disclosure panel. */
      as?: GhostAccordionContentElement
      /** Skips theme height animations even when motion is allowed. */
      disableAnimation?: boolean
      /**
       * Creates the panel's slot content when the panel is first opened, and
       * then keeps it. The panel element itself is always rendered.
       */
      lazy?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    disableAnimation: false,
    lazy: false,
  },
)

const innerRef = useTemplateRef<GhostCollapsibleContentExposed>('inner')

defineExpose<GhostAccordionContentExposed>({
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
  <GhostCollapsibleContent
    ref="inner"
    v-bind="$attrs"
    :as="as"
    :disable-animation="disableAnimation"
    :lazy="lazy"
  >
    <slot />
  </GhostCollapsibleContent>
</template>
