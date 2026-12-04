<script setup lang="ts">
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  collapsibleHostAllowsAnimationShell,
  ghostCollapsibleContextKey,
  resolveCollapsibleHtmlElement,
  type GhostCollapsibleContentElement,
  type GhostCollapsibleContentExposed,
} from './ghost-collapsible'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useCollapsibleContentHidden } from './use-collapsible-content-hidden'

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
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    disableAnimation: false,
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

const contentId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultContentId.value
})

const hasExplicitLabel = computed(() => {
  return (
    typeof attrs['aria-label'] === 'string' ||
    typeof attrs['aria-labelledby'] === 'string'
  )
})

watch(
  contentId,
  (id) => {
    context.setContentId(id === context.defaultContentId.value ? null : id)
  },
  { immediate: true },
)

onUnmounted(() => {
  context.setContentId(null)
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
      <slot />
    </div>
    <slot v-else />
  </component>
</template>
