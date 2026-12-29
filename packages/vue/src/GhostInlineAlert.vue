<script setup lang="ts">
import { computed, onMounted, useAttrs, useSlots, useTemplateRef } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostInlineAlertExposed,
  GhostInlineAlertProps,
} from './ghost-inline-alert'
import { useGhostInlineAlert } from './use-ghost-inline-alert'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    GhostInlineAlertProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    headingLevel: 3,
    announce: 'off',
  },
)

defineSlots<{
  icon(): unknown
  title(): unknown
  message(): unknown
  actions(): unknown
}>()

const slots = useSlots()
const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')

const hasIcon = computed(() => Boolean(slots['icon']))
const hasTitle = computed(() => Boolean(slots['title']))
const hasMessage = computed(() => Boolean(slots['message']))
const hasActions = computed(() => Boolean(slots['actions']))

const { as, headingTag, titleId, rootProps } = useGhostInlineAlert({
  as: () => props.as,
  headingLevel: () => props.headingLevel,
  announce: () => props.announce,
  hasTitle: () => hasTitle.value,
})

const hostAttrs = computed(() => ({
  ...attrs,
  ...rootProps.value,
  class: [attrs.class, rootProps.value.class],
}))

if (process.env.NODE_ENV !== 'production') {
  onMounted(() => {
    if (slots['default']) {
      logGhostCode('GHOST290')
    } else if (
      !hasTitle.value &&
      !hasMessage.value &&
      // A live region has to exist before its text, so it may start empty. A
      // `title` attribute shows that the text was meant for the slot.
      (props.announce === 'off' || 'title' in attrs)
    ) {
      logGhostCode('GHOST291')
    }
  })
}

defineExpose<GhostInlineAlertExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component :is="as" ref="element" v-bind="hostAttrs">
    <div v-if="hasIcon" data-part="icon" aria-hidden="true">
      <slot name="icon" />
    </div>
    <component :is="headingTag" v-if="hasTitle" :id="titleId" data-part="title">
      <slot name="title" />
    </component>
    <div v-if="hasMessage" data-part="message">
      <slot name="message" />
    </div>
    <div v-if="hasActions" data-part="actions">
      <slot name="actions" />
    </div>
  </component>
</template>
