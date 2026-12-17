<script setup lang="ts">
import {
  Fragment,
  computed,
  provide,
  shallowRef,
  useAttrs,
  useSlots,
  useTemplateRef,
  type VNodeArrayChildren,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTableContextKey,
  type GhostTableExposed,
  type GhostTableProps,
} from './ghost-table'
import {
  mergeGhostTablePartAttrs,
  useGhostTable,
  type GhostTableScrollContainerProps,
} from './use-ghost-table'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    GhostTableProps & /* @vue-ignore */ GhostHostAttributes<'table'>
  >(),
  {
    containHorizontal: false,
  },
)

defineSlots<{ default(): unknown }>()

const attrs = useAttrs()
const slots = useSlots()
const element = useTemplateRef<HTMLTableElement>('element')
const captionId = shallowRef<string | undefined>()
const defaultCaptionId = useGhostId('ghost-table-caption')

provide(ghostTableContextKey, {
  defaultCaptionId,
  captionId,
  setCaptionId(id: string | undefined) {
    captionId.value = id
  },
})

const { containHorizontal, tableProps, scrollContainerProps } = useGhostTable({
  containHorizontal: () => props.containHorizontal,
  scrollLabel: () => props.scrollLabel,
  captionId: () => captionId.value,
})

// GhostTableCaption marks its options instead of being imported here, so a
// table without a caption does not bundle the caption component.
function isGhostTableCaption(type: unknown): boolean {
  return (
    typeof type === 'object' &&
    type !== null &&
    (type as { ghostTableCaption?: unknown }).ghostTableCaption === true
  )
}

/** Id of a GhostTableCaption written directly in the default slot. */
function slotCaptionId(children: VNodeArrayChildren): string | undefined {
  for (const child of children) {
    if (Array.isArray(child)) {
      const found = slotCaptionId(child)
      if (found) return found
      continue
    }
    if (child == null || typeof child !== 'object') continue
    if (child.type === Fragment && Array.isArray(child.children)) {
      const found = slotCaptionId(child.children)
      if (found) return found
    } else if (isGhostTableCaption(child.type)) {
      const custom: unknown = child.props?.['id']
      return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultCaptionId.value
    }
  }
  return undefined
}

// Called from the template, not a computed: the slot may only run during
// render. The caption registers its id from its own setup, which runs after
// this element's attributes are rendered, so server HTML and the first client
// render would have an unnamed region. Finding the caption in the slot names
// it there; the registered id still covers a caption inside another
// component once mounted.
function buildScrollContainerAttrs(): GhostTableScrollContainerProps {
  const bindings = scrollContainerProps.value
  if (bindings['aria-label'] || bindings['aria-labelledby']) return bindings
  const id = slotCaptionId(slots['default']?.() ?? [])
  return id ? { ...bindings, 'aria-labelledby': id } : bindings
}

const mergedTableAttrs = computed(() =>
  mergeGhostTablePartAttrs(attrs, tableProps.value),
)

defineExpose<GhostTableExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <div v-if="containHorizontal" v-bind="buildScrollContainerAttrs()">
    <table ref="element" v-bind="mergedTableAttrs">
      <slot />
    </table>
  </div>
  <table v-else ref="element" v-bind="mergedTableAttrs">
    <slot />
  </table>
</template>
