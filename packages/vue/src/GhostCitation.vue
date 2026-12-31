<script setup lang="ts">
import {
  computed,
  onBeforeUpdate,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { resolveCitationDestination } from './citation-destination'
import CitationLink from './CitationLink.vue'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { logGhostCode } from './dev-codes'
import type {
  GhostCitationExposed,
  GhostCitationProps,
  GhostCitationSlots,
  GhostCitationSource,
} from './ghost-citation'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostHoverCardTriggerExposed } from './ghost-hover-card'
import { mergeLinkRel } from './ghost-link'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostCitationProps &
      /* @vue-ignore */ GhostHostAttributes<'a', 'href' | 'title'>
  >(),
  { title: undefined, description: undefined, messages: () => ({}) },
)

const configMessages = useConfigMessages('citation', () => props.messages)

const slots = defineSlots<GhostCitationSlots>()

const attrs = useAttrs()
const consumerScopeAttrs = useConsumerScopeAttrs()
const trigger = useTemplateRef<GhostHoverCardTriggerExposed>('trigger')

const destination = computed(() => resolveCitationDestination(props.href))

// An empty text is a missing one.
function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

const title = computed(() => textOf(props.title))
const description = computed(() => textOf(props.description))
const ownLabel = computed(() => textOf(attrs['aria-label']))

const source = computed((): GhostCitationSource => ({
  index: props.index,
  title: title.value,
  host: destination.value?.host,
}))

const name = computed(() => {
  if (ownLabel.value !== undefined) return ownLabel.value
  const newTab = attrs['target'] === '_blank'
  const label = configMessages.value?.label
  if (label) return label({ ...source.value, newTab })
  const text = title.value ?? source.value.host
  return `Source ${String(props.index)}${text ? `: ${text}` : ''}${newTab ? ' (Opens in new tab)' : ''}`
})

const isOpen = shallowRef(false)
const hasPreviewSlot = shallowRef(slots.preview !== undefined)
const hasPreview = computed(
  () =>
    destination.value !== undefined &&
    (title.value !== undefined ||
      description.value !== undefined ||
      hasPreviewSlot.value),
)

// Before the render, so a preview that loses its data closes first: focus in
// it returns to the link, and it does not open by itself when the data returns.
onBeforeUpdate(() => {
  hasPreviewSlot.value = slots.preview !== undefined
  if (!hasPreview.value) isOpen.value = false
})

function setOpen(open: boolean): void {
  isOpen.value = open && hasPreview.value
}

const linkId = computed(() => textOf(attrs['id']))

const linkAttrs = computed(() => ({
  ...attrs,
  class: ['ghost-citation', attrs.class],
  href: props.href,
  rel: mergeLinkRel(
    attrs['target'] as string | undefined,
    attrs['rel'] as string | undefined,
  ),
  'aria-label': name.value,
}))

// What only a link can use, listeners included: a click handler that opens the
// address would bring the refused address back.
const LINK_ONLY = /^(on[A-Z].*|target|rel|download|ping|tabindex|aria-label)$/

function textAttrs(): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !LINK_ONLY.test(key)),
  )
}

const hiddenText = computed(() => ownLabel.value ?? title.value)

// The themed wrapper marks the link. The preview renders elsewhere in the
// document, so it needs the mark too.
const previewAttrs = computed(() =>
  'data-themed' in attrs ? { 'data-themed': '' } : {},
)

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => (destination.value ? undefined : { href: props.href }),
    (refused) => {
      if (refused) {
        logGhostCode('GHOST180', {
          index: String(props.index),
          href: JSON.stringify(refused.href),
        })
      }
    },
    { immediate: true },
  )
}

defineExpose<GhostCitationExposed>({
  get element() {
    return trigger.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    trigger.value?.focus(options)
  },
  blur() {
    trigger.value?.blur()
  },
})
</script>

<template>
  <GhostHoverCard v-if="destination" :open="isOpen" @update:open="setOpen">
    <GhostHoverCardTrigger
      :id="linkId"
      ref="trigger"
      data-part="root"
      :as="CitationLink"
      :disabled="!hasPreview"
      :link-attrs="{ ...linkAttrs, ...consumerScopeAttrs() }"
      :has-preview="hasPreview"
    >
      <slot v-bind="source">[{{ index }}]</slot>
    </GhostHoverCardTrigger>
    <GhostHoverCardContent
      v-if="hasPreview"
      class="ghost-citation-preview"
      :offset="BUILT_IN_POPUP_OFFSET"
      :shift="{ padding: 8 }"
      v-bind="previewAttrs"
    >
      <slot name="preview" v-bind="source" :description="description">
        <div v-if="title" data-part="preview-title">{{ title }}</div>
        <div v-if="description" data-part="preview-description">
          {{ description }}
        </div>
        <div v-if="source.host" data-part="preview-host">{{ source.host }}</div>
      </slot>
    </GhostHoverCardContent>
  </GhostHoverCard>
  <span
    v-else
    v-bind="{ ...textAttrs(), class: ['ghost-citation', attrs.class] }"
    data-part="root"
    data-unlinked=""
  >
    <slot v-bind="source">[{{ index }}]</slot>
    <GhostVisuallyHidden v-if="hiddenText">{{
      ` ${hiddenText}`
    }}</GhostVisuallyHidden>
  </span>
</template>
