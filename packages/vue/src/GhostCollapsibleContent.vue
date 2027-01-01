<script setup lang="ts">
import { computed, inject, useAttrs, useTemplateRef, watch } from 'vue'

import { createOnce } from './create-once'
import {
  collapsibleHostAllowsAnimationShell,
  ghostCollapsibleContextKey,
  resolveCollapsibleHtmlElement,
  type GhostCollapsibleContentElement,
  type GhostCollapsibleContentExposed,
} from './ghost-collapsible'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useContentPartId } from './registration-owner'
import { containsFocus } from './use-auto-disclosure'
import { useCollapsibleContentHidden } from './use-collapsible-content-hidden'
import { openingMarkAttrs } from './use-opening-mark'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the disclosure panel. */
      as?: GhostCollapsibleContentElement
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

const injected = inject(ghostCollapsibleContextKey)
if (!injected) {
  throw new Error(
    'GhostCollapsibleContent must be used inside GhostCollapsible',
  )
}
const context = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveCollapsibleHtmlElement(hostRef.value))

const contentId = useContentPartId(context, () => true)

const hasContent = createOnce(
  () => context.isOpen.value,
  () => props.lazy,
)

const hasExplicitLabel = computed(() => {
  return (
    typeof attrs['aria-label'] === 'string' ||
    typeof attrs['aria-labelledby'] === 'string'
  )
})

const hasDataThemed = computed(() => 'data-themed' in attrs)
const useThemedAnimationShell = computed(
  () => hasDataThemed.value && collapsibleHostAllowsAnimationShell(props.as),
)
const dataAnimationOff = computed(
  () => props.disableAnimation || attrs['data-animation'] === 'off',
)

const panelHidden = useCollapsibleContentHidden({
  isOpen: () => context.isOpen.value,
  host: hostRef,
  disableAnimation: () => props.disableAnimation,
  dataAnimationOff: () => dataAnimationOff.value,
  hasDataThemed: () => hasDataThemed.value,
})

// Closing hides the element with focus, or removes it, and the browser then
// drops the focus to the page. So look before the update and act after it.
let closedOverFocus = false
watch(context.isOpen, (open) => {
  closedOverFocus = !open && containsFocus(element.value)
})
watch(
  context.isOpen,
  () => {
    const panel = element.value
    if (!closedOverFocus || !panel) return
    const { activeElement, body } = panel.ownerDocument
    // Only focus that is lost, or about to be. The app may have moved it.
    if (activeElement && activeElement !== body && !containsFocus(panel)) return
    const trigger = (
      panel.getRootNode() as Document | ShadowRoot
    ).getElementById(context.triggerId.value)
    // A native `disabled` refuses focus by itself.
    if (trigger?.getAttribute('aria-disabled') !== 'true') trigger?.focus()
  },
  { flush: 'post' },
)

const contentAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'id' && key !== 'hidden') {
      rest[key] = value
    }
  }

  const result: Record<string, unknown> = {
    ...rest,
    id: contentId.value,
    ...(panelHidden.value ? { hidden: true } : {}),
    ...openingMarkAttrs(context.opening.value),
    'data-part': 'content',
    'data-state': context.isOpen.value ? 'open' : 'closed',
    ...(props.disableAnimation ? { 'data-animation': 'off' } : {}),
  }

  if (!hasExplicitLabel.value && context.triggerRegistered.value) {
    result['aria-labelledby'] = context.triggerId.value
  }

  return result
})

defineExpose<GhostCollapsibleContentExposed>({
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
    :is="as"
    ref="host"
    class="ghost-collapsible-content"
    v-bind="contentAttrs"
  >
    <div v-if="useThemedAnimationShell" data-part="content-inner">
      <slot v-if="hasContent()" />
    </div>
    <slot v-else-if="hasContent()" />
  </component>
</template>
