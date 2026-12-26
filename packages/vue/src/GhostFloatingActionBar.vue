<script setup lang="ts">
import { computed, shallowRef, useId, useTemplateRef, watch } from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import type {
  GhostFloatingActionBarExposed,
  GhostFloatingActionBarProps,
  GhostFloatingActionBarSlots,
} from './ghost-floating-action-bar'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useFocusRecovery } from './use-focus-recovery'
import { useGhostPresence } from './use-ghost-presence'
import { useGhostToolbar } from './use-ghost-toolbar'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { useScrollEndReserve } from './use-scroll-end-reserve'

/*
 * The bar and its status element are two roots (docs/components/
 * floating-action-bar-spec.md): a live region has to be in the document before
 * its text arrives, so the status stays while the bar comes and goes. Its `top`
 * keeps it from adding to the height of the page: without one, an absolutely
 * positioned element stays below the last row, outside the scroll container.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostFloatingActionBarProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    returnFocus: undefined,
    messages: () => ({}),
  },
)

defineSlots<GhostFloatingActionBarSlots>()

// With two roots Vue gives neither the consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs()
const summaryId = useId()
const root = useTemplateRef<HTMLElement>('root')
const toolbar = useTemplateRef<HTMLElement>('toolbar')
const status = useTemplateRef<HTMLElement>('status')

/** The bar while it is open. During its exit it is already gone to the user. */
const openRoot = computed(() => (props.open ? (root.value ?? null) : null))

const { isPresent, dataState } = useGhostPresence({
  present: () => props.open,
  element: root,
})

const { rootProps: toolbarProps, focus } = useGhostToolbar({
  element: toolbar,
  label: () => props.label,
})

useScrollEndReserve(() => openRoot.value)

useFocusRecovery({
  region: () => openRoot.value,
  anchor: () => status.value,
  returnFocus: () => props.returnFocus?.(),
})

const configMessages = useConfigMessages(
  'floatingActionBar',
  () => props.messages,
)

// Not on load, and once per opening: a new label or count is not a new bar.
const announcement = shallowRef('')
watch(
  () => props.open,
  (open) => {
    announcement.value = open
      ? (configMessages.value?.opened?.(props.label) ??
        `${props.label} available`)
      : ''
  },
)

defineExpose<GhostFloatingActionBarExposed>({
  get element() {
    return openRoot.value
  },
  focus(options?: FocusOptions) {
    if (props.open) focus(options)
  },
})
</script>

<template>
  <div
    v-if="isPresent"
    ref="root"
    v-bind="{ ...$attrs, ...scopeAttrs() }"
    class="ghost-floating-action-bar"
    data-part="root"
    :data-state="dataState"
    :inert="!open || undefined"
  >
    <span v-if="$slots['summary']" :id="summaryId" data-part="summary">
      <slot name="summary" />
    </span>
    <div
      ref="toolbar"
      v-bind="toolbarProps"
      data-part="toolbar"
      :aria-describedby="$slots['summary'] ? summaryId : undefined"
    >
      <slot />
    </div>
  </div>
  <span
    ref="status"
    class="ghost-floating-action-bar-status"
    data-part="status"
    role="status"
    :style="[visuallyHiddenStyle, { top: '0' }]"
    >{{ announcement }}</span
  >
</template>
