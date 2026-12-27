<script setup lang="ts" generic="TTarget extends GhostCardElement = 'article'">
import { computed, useAttrs, useSlots, useTemplateRef } from 'vue'

import type {
  GhostCardElement,
  GhostCardExposed,
  GhostCardProps,
} from './ghost-card'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { useGhostCard } from './use-ghost-card'
import { useGhostInteractiveSurface } from './use-ghost-interactive-surface'

defineOptions({
  inheritAttrs: false,
})

const { as = 'article', effects = [] } = defineProps<
  Omit<GhostCardProps, 'as'> & {
    /**
     * Root element. Default `article` for self-contained summaries.
     * @default 'article'
     */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostCardElement
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'article', 'as' | 'effects'>
>()

defineSlots<{
  header?(): unknown
  default?(): unknown
  footer?(): unknown
}>()

const slots = useSlots()
const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')

const hasHeader = computed(() => Boolean(slots['header']))
const hasContent = computed(() => Boolean(slots['default']))
const hasFooter = computed(() => Boolean(slots['footer']))

const spotlightActive = computed(() => effects.includes('spotlight'))

const {
  as: root,
  rootProps: cardRootProps,
  isActionRoot,
} = useGhostCard({
  as: () => as,
})

const partTag = computed(() => (isActionRoot.value ? 'span' : 'div'))

const { rootProps: interactiveRootProps } = useGhostInteractiveSurface(
  element,
  {
    effects: () => (spotlightActive.value ? ['spotlight'] : []),
    stateAttribute: 'data-interactive-state',
  },
)

const hostAttrs = computed(() => ({
  ...attrs,
  ...cardRootProps.value,
  ...interactiveRootProps.value,
  ...(as === 'button' && attrs['type'] === undefined
    ? { type: 'button' as const }
    : {}),
  class: [attrs.class, cardRootProps.value.class],
}))

defineExpose<GhostCardExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component :is="root" ref="element" v-bind="hostAttrs">
    <span v-if="spotlightActive" data-part="glow" aria-hidden="true" />
    <component :is="partTag" v-if="hasHeader" data-part="header">
      <slot name="header" />
    </component>
    <component :is="partTag" v-if="hasContent" data-part="content">
      <slot />
    </component>
    <component :is="partTag" v-if="hasFooter" data-part="footer">
      <slot name="footer" />
    </component>
  </component>
</template>
