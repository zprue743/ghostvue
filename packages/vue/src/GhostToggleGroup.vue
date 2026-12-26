<script
  setup
  lang="ts"
  generic="
    Type extends GhostToggleGroupType = 'single',
    Value extends string = string
  "
>
import { computed, provide, useAttrs, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostToggleGroupContextKey,
  resolveToggleGroupHtmlElement,
  type GhostToggleGroupElement,
  type GhostToggleGroupExposed,
  type GhostToggleGroupModelValue,
  type GhostToggleGroupType,
  type GhostToggleGroupValue,
} from './ghost-toggle-group'
import { applyToggleGroupSelectionTabStops } from './sync-toggle-group-selection-tab-stops'
import { useGhostToggleGroup } from './use-ghost-toggle-group'
import { useRovingFocus } from './use-roving-focus'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /**
       * Single vs multiple pressed items. Sets the `update:modelValue` payload:
       * a `string` or `undefined`, or a `string[]` in multiple mode.
       */
      // The SFC compiler reads the runtime types from the plain halves of these
      // intersections, not from the generic ones.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      type?: Type & GhostToggleGroupType
      /** Controlled selection; shape follows `type`. */
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      modelValue?: (Value & string) | readonly Value[] | undefined
      /** Initial selection when `modelValue` is omitted. */
      defaultValue?: string | readonly string[] | undefined
      /** Arrow-key roving layout, rendered as `data-orientation` on the root. */
      orientation?: 'horizontal' | 'vertical'
      /** Explicit text direction for horizontal arrow keys. When omitted, they follow the computed CSS `direction`. */
      dir?: 'ltr' | 'rtl' | undefined
      /** Root host element. */
      as?: GhostToggleGroupElement
      /** Disables every item. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'dir'>
  >(),
  {
    // The generic default is `'single'` too; only the type needs help.
    type: 'single' as never,
    modelValue: undefined,
    defaultValue: undefined,
    orientation: 'horizontal',
    dir: undefined,
    as: 'div',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: GhostToggleGroupModelValue<Type, Value>]
}>()

defineSlots<{
  default?(): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveToggleGroupHtmlElement(hostRef.value))

const group = useGhostToggleGroup({
  type: () => props.type ?? 'single',
  // Never written to: multiple mode always emits a new array.
  modelValue: () => props.modelValue as GhostToggleGroupValue,
  defaultValue: () => props.defaultValue as GhostToggleGroupValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  disabled: () => props.disabled,
  onValueChange: (next) => {
    // Sound for the mode: `toggle` builds an array in multiple mode and one
    // string or `undefined` otherwise.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
    emit('update:modelValue', next as GhostToggleGroupModelValue<Type, Value>)
  },
})

useRovingFocus(element, {
  orientation: () => group.orientation.value,
  dir: () => group.dir.value,
  loop: true,
})

watch(
  () =>
    [
      group.modelValue.value,
      group.tabStopValue.value,
      group.registryVersion.value,
    ] as const,
  () => {
    const root = element.value
    if (root) {
      applyToggleGroupSelectionTabStops(root, group.tabStopValue.value)
    }
  },
  { flush: 'post' },
)

function onFocusOut(event: FocusEvent): void {
  const root = element.value
  if (!root) {
    return
  }
  const related = event.relatedTarget
  if (related instanceof Node && root.contains(related)) {
    return
  }
  applyToggleGroupSelectionTabStops(root, group.tabStopValue.value)
}

const rootAttrs = computed(() => {
  const rootClass = 'ghost-toggle-group'
  const base: Record<string, unknown> = {
    role: 'group',
    'data-part': 'root',
    'data-ghost-toggle-group': '',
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

provide(ghostToggleGroupContextKey, {
  type: group.type,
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
  syncSelectionTabStops(groupRoot) {
    applyToggleGroupSelectionTabStops(groupRoot, group.tabStopValue.value)
  },
})

defineExpose<GhostToggleGroupExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    const root = element.value
    if (!root) {
      return
    }
    const stop = applyToggleGroupSelectionTabStops(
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
  </component>
</template>
