<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useTemplateRef,
  watch,
  type CSSProperties,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostSplitterContextKey,
  type GhostSplitterExposed,
  type GhostSplitterPanelProps,
} from './ghost-splitter'

defineOptions({ inheritAttrs: false })

const props = defineProps<
  GhostSplitterPanelProps & /* @vue-ignore */ GhostHostAttributes<'div'>
>()

defineSlots<{
  /** Content of the panel. It stays mounted while the panel is collapsed. */
  default?(): unknown
}>()

const context = inject(ghostSplitterContextKey)
if (!context) {
  throw new Error('GhostSplitterPanel must be used inside GhostSplitter')
}
const {
  orientation,
  primary,
  isUnsplit,
  isCollapsed: isSplitterCollapsed,
  min,
  secondaryMin,
  panels,
  panelIds,
} = context

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')
const isPrimary = computed(() => props.side === primary.value)
const isCollapsed = computed(() => isPrimary.value && isSplitterCollapsed.value)

/*
 * Flexbox applies every limit, so the server draws the right layout without
 * knowing the width:
 *
 * - Each panel starts from its own minimum. Where both do not fit, they shrink
 *   in proportion to it.
 * - The primary panel then takes the space that is left until it has its size,
 *   which is a maximum here. Its share of that space is so much larger that the
 *   other panel only gets what the primary one does not want.
 *
 * The size is a custom property of the root, so a drag renders no panel.
 */
const layout = computed((): CSSProperties | undefined => {
  if (isUnsplit.value) return undefined
  const isHorizontal = orientation.value === 'horizontal'
  if (isCollapsed.value) {
    return {
      boxSizing: 'border-box',
      flex: '0 0 0px',
      overflow: 'hidden',
      // Not `display: none`, which would lose the scroll positions.
      visibility: 'hidden',
      ...(isHorizontal
        ? { minInlineSize: 0, paddingInline: 0, borderInlineWidth: 0 }
        : { minBlockSize: 0, paddingBlock: 0, borderBlockWidth: 0 }),
    }
  }
  const limit = isPrimary.value
    ? `max(var(--_ghost-splitter-size), ${min.value})`
    : undefined
  return {
    boxSizing: 'border-box',
    flex: isPrimary.value
      ? `1000000 1 ${min.value}`
      : `1 1 ${secondaryMin.value}`,
    ...(isHorizontal
      ? { minInlineSize: 0, maxInlineSize: limit }
      : { minBlockSize: 0, maxBlockSize: limit }),
  }
})

const generatedId = panelIds[props.side].value

onMounted(() => {
  panels[props.side].value = element.value
  // After mount, because the handle can render before this panel on the server.
  watch(
    () => attrs['id'],
    (id) => {
      panelIds[props.side].value = typeof id === 'string' ? id : generatedId
    },
    { immediate: true },
  )
})

onBeforeUnmount(() => {
  // A replacement panel may already have registered.
  if (panels[props.side].value === element.value) {
    panels[props.side].value = null
    panelIds[props.side].value = generatedId
  }
})

defineExpose<GhostSplitterExposed>({
  get element() {
    return element.value ?? null
  },
})
</script>

<template>
  <div
    :id="generatedId"
    ref="element"
    v-bind="$attrs"
    class="ghost-splitter-panel"
    data-part="panel"
    :data-orientation="isUnsplit ? undefined : orientation"
    :data-side="side"
    :data-primary="isPrimary ? '' : undefined"
    :data-state="
      isPrimary ? (isCollapsed ? 'collapsed' : 'expanded') : undefined
    "
    :data-unsplit="isUnsplit ? '' : undefined"
    :inert="isCollapsed || undefined"
    :style="layout"
  >
    <slot />
  </div>
</template>
