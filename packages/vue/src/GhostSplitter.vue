<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { getFocusableElements } from './get-tabbable-elements'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostSplitterContextKey,
  type GhostSplitterEmits,
  type GhostSplitterExposed,
  type GhostSplitterProps,
  type GhostSplitterSide,
} from './ghost-splitter'
import {
  getSplitterLimits,
  measureLength,
  resolveSplitterSize,
  toSplitterCss,
} from './splitter-layout'
import { useControllableState } from './use-controllable-state'

const props = withDefaults(
  defineProps<
    GhostSplitterProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    size: undefined,
    defaultSize: 50,
    primary: 'start',
    orientation: 'horizontal',
    min: 10,
    secondaryMin: 10,
    step: 5,
    collapsible: false,
    collapsed: undefined,
    defaultCollapsed: false,
    disabled: false,
    unsplit: false,
  },
)

const emit = defineEmits<GhostSplitterEmits>()

defineSlots<{
  /** A start panel, a handle and an end panel, in this order. */
  default?(): unknown
}>()

const generatedId = useId()
const root = useTemplateRef<HTMLElement>('root')
const handle = shallowRef<HTMLElement | null>(null)
const panels = {
  start: shallowRef<HTMLElement | null>(null),
  end: shallowRef<HTMLElement | null>(null),
}
const isDragging = shallowRef(false)

const sizeModel = useControllableState<number>({
  prop: () => props.size,
  defaultValue: () => props.defaultSize,
  onChange: (size) => {
    emit('update:size', size)
  },
})
const collapsedModel = useControllableState<boolean>({
  prop: () => props.collapsed,
  defaultValue: () => props.defaultCollapsed,
  onChange: (collapsed) => {
    emit('update:collapsed', collapsed)
  },
})

const size = computed(() =>
  resolveSplitterSize(sizeModel.value, props.defaultSize),
)
const isCollapsed = computed(
  () => props.collapsible && collapsedModel.value && !props.unsplit,
)

/** Pixels along the splitter. 0 until mount, and while it is hidden. */
const metrics = shallowRef({ total: 0, handle: 0 })

function measure(): number {
  if (!root.value) return 0
  const isHorizontal = props.orientation === 'horizontal'
  const next = {
    total: measureLength(root.value, isHorizontal).inner,
    handle: handle.value ? measureLength(handle.value, isHorizontal).outer : 0,
  }
  if (
    next.total !== metrics.value.total ||
    next.handle !== metrics.value.handle
  ) {
    metrics.value = next
  }
  return next.total
}

// What the user asked for last. A controlled parent takes its time to apply it,
// or ignores it, and `resizeEnd` reports the request.
let requested = { size: 0, collapsed: false }

function setSize(next: number): void {
  if (next === requested.size) return
  requested.size = next
  sizeModel.value = next
}

provide(ghostSplitterContextKey, {
  orientation: computed(() => props.orientation),
  primary: computed(() => props.primary),
  disabled: computed(() => props.disabled),
  isUnsplit: computed(() => props.unsplit),
  isCollapsible: computed(() => props.collapsible),
  isCollapsed,
  isDragging,
  min: computed(() => toSplitterCss(props.min)),
  secondaryMin: computed(() => toSplitterCss(props.secondaryMin)),
  step: computed(() => props.step),
  size,
  limits: computed(() =>
    getSplitterLimits(
      size.value,
      props.min,
      props.secondaryMin,
      metrics.value.total,
      metrics.value.handle,
    ),
  ),
  snapshot() {
    const before = { size: size.value, collapsed: isCollapsed.value }
    // As it was given, also when it is outside 0 to 100.
    const model = sizeModel.value
    requested = { ...before }
    return () => {
      if (requested.size !== before.size) sizeModel.value = model
      if (requested.collapsed !== before.collapsed) {
        collapsedModel.value = before.collapsed
      }
    }
  },
  measure,
  set(next) {
    if (next.size !== undefined) setSize(next.size)
    if (
      next.collapsed !== undefined &&
      next.collapsed !== requested.collapsed
    ) {
      requested.collapsed = next.collapsed
      collapsedModel.value = next.collapsed
    }
  },
  commit(sizeWhenCollapsed) {
    if (requested.collapsed && sizeWhenCollapsed !== undefined) {
      setSize(sizeWhenCollapsed)
    }
    emit('resizeEnd', { ...requested })
  },
  root,
  handle,
  panels,
  panelIds: {
    start: shallowRef(`${generatedId}-start`),
    end: shallowRef(`${generatedId}-end`),
  },
})

// Focus must not stay in a panel that is about to be hidden and inert.
const hiddenSide = computed(() =>
  isCollapsed.value ? props.primary : undefined,
)
watch(hiddenSide, (side) => {
  if (!side || !panels[side].value?.contains(document.activeElement)) return
  void nextTick(() => {
    const active = document.activeElement
    // The app may have moved focus itself.
    if (
      active &&
      active !== document.body &&
      !panels[side].value?.contains(active)
    ) {
      return
    }
    if (!props.disabled) {
      handle.value?.focus()
      return
    }
    const other: GhostSplitterSide = side === 'start' ? 'end' : 'start'
    const element = panels[other].value
    // The one nearest to the panel that went.
    if (element) {
      getFocusableElements(element)
        .at(other === 'end' ? 0 : -1)
        ?.focus()
    }
  })
})

watch(() => props.orientation, measure, { flush: 'post' })

// The panel above a focused field gets much longer or shorter.
watch(
  () => props.unsplit,
  () => {
    measure()
    const active = document.activeElement
    // jsdom has no scrollIntoView.
    if (active && 'scrollIntoView' in active && root.value?.contains(active)) {
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  },
  { flush: 'post' },
)

let observer: ResizeObserver | undefined

onMounted(() => {
  measure()
  if (root.value && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    observer.observe(root.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => [props.size, props.defaultSize] as (number | string | undefined)[],
    (values) => {
      const invalid = values.find(
        (value) =>
          value !== undefined &&
          !(typeof value === 'number' && value >= 0 && value <= 100),
      )
      if (invalid !== undefined) {
        logGhostCode('GHOST216', { size: String(invalid) })
      }
    },
    { immediate: true },
  )
  const reportMissingParts = async (): Promise<void> => {
    await nextTick()
    if (!root.value) return
    const missing = [
      panels.start.value ? '' : '<GhostSplitterPanel side="start">',
      handle.value || props.unsplit ? '' : '<GhostSplitterHandle>',
      panels.end.value ? '' : '<GhostSplitterPanel side="end">',
    ].filter(Boolean)
    if (missing.length > 0) {
      logGhostCode('GHOST217', { parts: missing.join(', ') })
    }
  }
  onMounted(reportMissingParts)
  // A handle is only needed from here on.
  watch(() => props.unsplit, reportMissingParts)
}

defineExpose<GhostSplitterExposed>({
  get element() {
    return root.value ?? null
  },
})
</script>

<template>
  <div
    ref="root"
    class="ghost-splitter"
    data-part="root"
    :data-orientation="unsplit ? undefined : orientation"
    :data-state="isCollapsed ? 'collapsed' : 'expanded'"
    :data-dragging="isDragging ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :data-unsplit="unsplit ? '' : undefined"
    :style="
      unsplit
        ? undefined
        : {
            display: 'flex',
            flexDirection: orientation === 'horizontal' ? 'row' : 'column',
            '--_ghost-splitter-size': `${size}%`,
          }
    "
  >
    <slot />
  </div>
</template>
