<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostListboxGroupContextKey,
  resolveListboxHtmlElement,
  type GhostListboxLabelElement,
  type GhostListboxLabelExposed,
} from './ghost-listbox'
import { useGhostId } from './use-ghost-id'

// Fallthrough attributes are merged in `labelAttrs` so a consumer
// `data-part` cannot replace the label's styling hook.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Host element for the group label. */
      as?: GhostListboxLabelElement
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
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

// Consumer attributes first so the owned id and data-part win; class and
// style merge. A consumer id is already honored through labelId.
const labelAttrs = computed(() =>
  mergeProps(attrs, {
    id: labelId.value,
    class: 'ghost-listbox-label',
    'data-part': 'label',
  }),
)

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
  <component :is="props.as" ref="host" v-bind="labelAttrs">
    <slot />
  </component>
</template>
