<script
  setup
  lang="ts"
  generic="
    Mode extends GhostTreeSelectionMode = 'single',
    Deselect extends boolean = false
  "
>
import {
  computed,
  onMounted,
  onUnmounted,
  provide,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTreeContextKey,
  resolveTreeHtmlElement,
  type GhostTreeDirection,
  type GhostTreeElement,
  type GhostTreeExposed,
  type GhostTreeModelValue,
  type GhostTreeSelectionMode,
  type GhostTreeSelectPayload,
  type GhostTreeSlotProps,
  type GhostTreeTogglePayload,
  type GhostTreeValue,
} from './ghost-tree'
import { treeRootKey } from './tree-long-list'
import { useTreeRoot } from './use-ghost-tree'

// Explicit `undefined` defaults keep `modelValue` / `expanded` uncontrolled
// when omitted instead of Vue coercing them to empty values. `allowDeselect` has
// no entry, because `false` is not assignable to `Deselect`; Vue still casts an
// absent Boolean prop to `false`.
const props = withDefaults(
  defineProps<
    {
      /** Tag name or component rendered for the `role="tree"` container. */
      as?: GhostTreeElement
      /**
       * `'single'` or `'multiple'` selection. Sets the `update:modelValue`
       * payload: a `string`, or a `string[]` in multiple mode.
       */
      // The SFC compiler reads the runtime type from the union, not from `Mode`.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      selectionMode?: Mode & GhostTreeSelectionMode
      /** Controlled selection (`v-model`). Omit for uncontrolled mode. */
      modelValue?: GhostTreeValue
      /** Initial uncontrolled selection. */
      defaultValue?: GhostTreeValue
      /** Controlled expanded branch values (`v-model:expanded`). */
      expanded?: string[] | undefined
      /** Initial expanded branch values when `expanded` is omitted. */
      defaultExpanded?: string[]
      /**
       * In single mode, re-activating the selected node clears the selection,
       * so `update:modelValue` can emit `undefined`. Defaults to `false`.
       */
      // The SFC compiler needs the explicit boolean to cast a bare attribute
      // to true, as GhostSlider does for `range`.
      // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
      allowDeselect?: Deselect & boolean
      /**
       * Items are checkboxes, with `aria-checked` in place of `aria-selected`.
       * Needs `selectionMode="multiple"`. Partly checked parents come from
       * `indeterminate` on the item; the tree computes none.
       */
      checkable?: boolean
      /** Pointer clicks on a branch row also toggle expansion. */
      expandOnClick?: boolean
      /** `ArrowDown` / `ArrowUp` wrap at the ends of the visible node list. */
      loop?: boolean
      /** Explicit writing direction. When omitted, the root's computed CSS `direction`. */
      dir?: GhostTreeDirection | undefined
      /** Disables every interaction in the tree. */
      disabled?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<
      'ul',
      'dir' | 'onSelect' | 'onToggle'
    >
  >(),
  {
    as: 'ul',
    // The generic default is `'single'` too; only the type needs help.
    selectionMode: 'single' as never,
    modelValue: undefined,
    defaultValue: undefined,
    expanded: undefined,
    defaultExpanded: () => [],
    checkable: false,
    expandOnClick: true,
    loop: false,
    dir: undefined,
    disabled: false,
  },
)

const emit = defineEmits<{
  /**
   * Next selection: an item `value` or `undefined` in `'single'` mode, a new
   * array of values in `'multiple'` mode. The consumer's array is never
   * mutated.
   */
  'update:modelValue': [value: GhostTreeModelValue<Mode, Deselect>]
  /**
   * Next expanded branch values, always a new array. `*` adds every newly
   * expanded sibling in one emission.
   */
  'update:expanded': [expanded: string[]]
  /**
   * Emitted when the selection action on an enabled item proposes a change,
   * with the item `value` and the requested `selected` state. Not emitted
   * when the selected item is re-activated in `'single'` mode without
   * `allowDeselect`.
   */
  select: [payload: GhostTreeSelectPayload]
  /**
   * Emitted when an enabled branch is asked to expand or collapse, with the
   * branch `value` and the requested `expanded` state. `*` emits it once for
   * each sibling it expands.
   */
  toggle: [payload: GhostTreeTogglePayload]
}>()

defineSlots<{
  default?(props: GhostTreeSlotProps): unknown
}>()

const hostRef = useTemplateRef('host')
const element = computed(() => resolveTreeHtmlElement(hostRef.value))

const tree = useTreeRoot({
  selectionMode: () => props.selectionMode,
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  expanded: () => props.expanded,
  defaultExpanded: () => props.defaultExpanded,
  allowDeselect: () => props.allowDeselect,
  loop: () => props.loop,
  disabled: () => props.disabled,
  dir: () => props.dir,
  rootElement: element,
  onValueChange: (value) => {
    // Sound: `select` writes an array in multiple mode, else the value, or
    // `undefined` with `allowDeselect`.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- vue-tsc needs the cast; ESLint compares only the constraints
    emit('update:modelValue', value as GhostTreeModelValue<Mode, Deselect>)
  },
  onExpandedChange: (expanded) => {
    emit('update:expanded', expanded)
  },
  onSelect: (payload) => {
    emit('select', payload)
  },
  onToggle: (payload) => {
    emit('toggle', payload)
  },
})

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.checkable && props.selectionMode !== 'multiple',
    (ignored) => {
      if (ignored) {
        logGhostCode('GHOST260')
      }
    },
    { immediate: true },
  )
}

provide(treeRootKey, { ...tree, element, attrs: useAttrs() })
provide(ghostTreeContextKey, {
  tree,
  checkable: computed(
    () => props.checkable && props.selectionMode === 'multiple',
  ),
  expandOnClick: computed(() => props.expandOnClick),
})

// A long list scrolls, which makes the element a Tab stop in Firefox. It is one
// only without items, so that focus has somewhere to stay until they arrive.
const rootTabindex = computed(
  () => tree.longList.value && (tree.longList.value.isEmpty() ? 0 : -1),
)

// Listeners attach after mount (SSR-safe) and after Vue's own invokers so a
// consumer `@keydown` that calls `preventDefault()` opts out of tree handling.
let stopListenerWatch: (() => void) | undefined

onMounted(() => {
  stopListenerWatch = watch(
    element,
    (host, _previous, onCleanup) => {
      if (!host) {
        return
      }
      host.addEventListener('keydown', tree.handleKeydown)
      host.addEventListener('focusin', tree.handleFocusIn)
      onCleanup(() => {
        host.removeEventListener('keydown', tree.handleKeydown)
        host.removeEventListener('focusin', tree.handleFocusIn)
      })
    },
    { immediate: true },
  )
})

onUnmounted(() => {
  stopListenerWatch?.()
})

const slotProps = computed<GhostTreeSlotProps>(() => ({
  modelValue: tree.modelValue.value,
  expanded: tree.expanded.value,
  focusedValue: tree.focusedValue.value,
  isSelected: tree.isSelected,
  isExpanded: tree.isExpanded,
  select: tree.select,
  toggleExpanded: tree.toggleExpanded,
  expandAllSiblings: tree.expandAllSiblings,
}))

defineExpose<GhostTreeExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    const value = tree.tabStopValue.value
    if (value !== undefined) {
      tree.focusNode(value, options)
    }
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
    class="ghost-tree"
    role="tree"
    :tabindex="rootTabindex"
    :aria-multiselectable="selectionMode === 'multiple' ? 'true' : undefined"
    :aria-disabled="disabled ? 'true' : undefined"
    data-part="root"
    data-ghost-tree=""
    :data-dir="tree.dir.value"
    :data-disabled="disabled ? '' : undefined"
  >
    <slot v-bind="slotProps" />
  </component>
</template>
