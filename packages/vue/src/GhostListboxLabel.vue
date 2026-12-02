<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
} from 'vue'

import {
  ghostListboxGroupContextKey,
  resolveListboxHtmlElement,
  type GhostListboxLabelElement,
  type GhostListboxLabelExposed,
} from './ghost-listbox'
import { useGhostId } from './use-ghost-id'

const props = withDefaults(
  defineProps<{
    /** Host element for the group label. */
    as?: GhostListboxLabelElement
  }>(),
  {
    as: 'div',
  },
)

defineSlots<{
  /** Visible group label text. */
  default(): unknown
}>()

const group = inject(ghostListboxGroupContextKey, null)
const attrs = useAttrs()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed<HTMLElement | null>(() =>
  resolveListboxHtmlElement(hostRef.value),
)
const fallbackId = useGhostId('ghost-listbox-label')

const labelId = computed(() => {
  const custom = attrs['id']
  if (typeof custom === 'string' && custom.length > 0) {
    return custom
  }
  return group ? group.defaultLabelId.value : fallbackId.value
})

// Registered in setup so the group's `aria-labelledby` is in server HTML.
const unregister = group?.registerLabel(() => labelId.value)
onBeforeUnmount(() => {
  unregister?.()
})

defineExpose<GhostListboxLabelExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component
    :is="props.as"
    :id="labelId"
    ref="host"
    class="ghost-listbox-label"
    data-part="label"
  >
    <slot />
  </component>
</template>
