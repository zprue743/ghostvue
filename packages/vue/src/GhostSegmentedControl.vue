<script
  setup
  lang="ts"
  generic="Value extends string = string, Deselect extends boolean = false"
>
import {
  computed,
  onMounted,
  onUpdated,
  provide,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostSegmentedControlContextKey,
  resolveSegmentedControlHtmlElement,
  type GhostSegmentedControlElement,
  type GhostSegmentedControlExposed,
  type GhostSegmentedControlModelValue,
  type GhostSegmentedControlValue,
} from './ghost-segmented-control'
import { applySegmentedControlSelectionTabStops } from './sync-toggle-group-selection-tab-stops'
import GhostSegmentedControlIndicator from './GhostSegmentedControlIndicator.vue'
import { useGhostSegmentedControl } from './use-ghost-segmented-control'
import { useRovingFocus } from './use-roving-focus'

defineOptions({
  inheritAttrs: false,
})

// `deselectable` has no default entry, because `false` is not assignable to
// `Deselect`; Vue still casts an absent Boolean prop to `false`.
const props = withDefaults(
  defineProps<
    {
      /** Controlled selection. */
      // The SFC compiler reads the runtime types of this prop and of
      // `deselectable` from the plain halves of the intersections.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      modelValue?: (Value & string) | undefined
      /** Initial selection when `modelValue` is omitted. */
      defaultValue?: GhostSegmentedControlValue
      /**
       * Arrow-key roving layout and indicator slide axis, rendered as
       * `data-orientation` on the root.
       */
      orientation?: 'horizontal' | 'vertical'
      /** Explicit text direction for horizontal arrow keys. When omitted, they follow the computed CSS `direction`. */
      dir?: 'ltr' | 'rtl' | undefined
      /** Root host element. */
      as?: GhostSegmentedControlElement
      /** Disables every item. */
      disabled?: boolean
      /**
       * When false, pressing the active segment keeps it selected (default view
       * switching). When true, `update:modelValue` can emit `undefined`.
       * Defaults to `false`.
       */
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      deselectable?: Deselect & boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    orientation: 'horizontal',
    dir: undefined,
    as: 'div',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: GhostSegmentedControlModelValue<Value, Deselect>]
}>()

defineSlots<{
  default?(): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() =>
  resolveSegmentedControlHtmlElement(hostRef.value),
)

const group = useGhostSegmentedControl({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  disabled: () => props.disabled,
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
  deselectable: () => props.deselectable as boolean,
  onValueChange: (next) => {
    // Sound: `next` is only `undefined` when `deselectable` allows it.
    emit(
      'update:modelValue',
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
      next as GhostSegmentedControlModelValue<Value, Deselect>,
    )
  },
})

useRovingFocus(element, {
  orientation: () => group.orientation.value,
  dir: () => group.dir.value,
  loop: true,
})

function syncAfterDomUpdate(): void {
  const root = element.value
  if (!root) {
    return
  }
  group.reconcileItemOrderFromDom(root)
  applySegmentedControlSelectionTabStops(root, group.tabStopValue.value)
}

watch(
  () =>
    [
      group.modelValue.value,
      group.tabStopValue.value,
      group.registryVersion.value,
    ] as const,
  () => {
    syncAfterDomUpdate()
  },
  { flush: 'post' },
)

onMounted(() => {
  syncAfterDomUpdate()
})

onUpdated(() => {
  syncAfterDomUpdate()
})

function onFocusOut(event: FocusEvent): void {
  const root = element.value
  if (!root) {
    return
  }
  const related = event.relatedTarget
  if (related instanceof Node && root.contains(related)) {
    return
  }
  applySegmentedControlSelectionTabStops(root, group.tabStopValue.value)
}

const rootAttrs = computed(() => {
  const rootClass = 'ghost-segmented-control'
  const base: Record<string, unknown> = {
    role: 'group',
    'data-part': 'root',
    'data-ghost-segmented-control': '',
    'aria-disabled': group.groupDisabled.value ? 'true' : undefined,
    // ARIA does not allow `aria-orientation` on `role="group"` (axe
    // `aria-allowed-attr`), and a group of toggle buttons has no orientation
    // to announce. The layout axis is a styling hook only, always present so
    // recipes can select either axis without a `:not()` fallback.
    'data-orientation': group.orientation.value,
  }
  const extraClass = attrs.class
  return {
    ...attrs,
    ...base,
    class: extraClass ? [rootClass, extraClass] : rootClass,
  }
})

provide(ghostSegmentedControlContextKey, {
  modelValue: group.modelValue,
  orientation: group.orientation,
  dir: group.dir,
  groupDisabled: group.groupDisabled,
  isPressed: group.isPressed,
  toggle: group.toggle,
  registerItem: group.registerItem,
  setItemDisabled: group.setItemDisabled,
  unregisterItem: group.unregisterItem,
  tabStopValue: group.tabStopValue,
  registryVersion: group.registryVersion,
  itemCount: group.itemCount,
  selectedIndex: group.selectedIndex,
  syncSelectionTabStops(groupRoot) {
    applySegmentedControlSelectionTabStops(groupRoot, group.tabStopValue.value)
  },
})

defineExpose<GhostSegmentedControlExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    const root = element.value
    if (!root) {
      return
    }
    const stop = applySegmentedControlSelectionTabStops(
      root,
      group.tabStopValue.value,
    )
    stop?.focus(options)
  },
  blur() {
    const active = document.activeElement
    const root = element.value
    if (root && active instanceof HTMLElement && root.contains(active)) {
      active.blur()
    }
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="rootAttrs" @focusout="onFocusOut">
    <slot />
    <GhostSegmentedControlIndicator />
  </component>
</template>
