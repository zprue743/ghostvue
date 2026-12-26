<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostInputGroupContextKey,
  type GhostInputGroupTextExposed,
} from './ghost-input-group'
import { useGhostId } from './use-ghost-id'

const props = withDefaults(
  defineProps<
    {
      decorative?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'span'>
  >(),
  {
    decorative: false,
  },
)

const context = inject(ghostInputGroupContextKey, null)
if (!context) {
  throw new Error('GhostInputGroupText must be used inside GhostInputGroup')
}

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')
const textId = useGhostId(undefined, () => {
  const id = attrs['id']
  return typeof id === 'string' ? id : undefined
})
const descriptionId = computed(() =>
  props.decorative ? undefined : textId.value,
)

let unregister: (() => void) | undefined

onMounted(() => {
  if (element.value) {
    unregister = context.registerText({ element: element.value, descriptionId })
  }
})

onBeforeUnmount(() => {
  unregister?.()
})

defineExpose<GhostInputGroupTextExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <span
    :id="textId"
    ref="element"
    class="ghost-input-group-text"
    data-part="text"
    :aria-hidden="decorative ? 'true' : undefined"
  >
    <slot />
  </span>
</template>
