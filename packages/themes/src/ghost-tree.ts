import {
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostTree as GhostUnstyledTree,
  type GhostHostAttributes,
  type GhostTreeDirection,
  type GhostTreeElement,
  type GhostTreeExposed,
  type GhostTreeModelValue,
  type GhostTreeSelectionMode,
  type GhostTreeSelectPayload,
  type GhostTreeSlotProps,
  type GhostTreeTogglePayload,
  type GhostTreeValue,
} from '@ghostvue/vue'

/** Props the themed {@link GhostTree} declares itself. */
interface ThemedTreeProps<
  Mode extends GhostTreeSelectionMode = 'single',
  Deselect extends boolean = false,
> {
  as?: GhostTreeElement
  selectionMode?: Mode
  modelValue?: GhostTreeValue
  defaultValue?: GhostTreeValue
  expanded?: string[] | undefined
  defaultExpanded?: string[]
  // The explicit boolean lets a bare `allow-deselect` attribute select
  // `Deselect = true`, as on the headless root.
  allowDeselect?: Deselect & boolean
  checkable?: boolean
  expandOnClick?: boolean
  loop?: boolean
  dir?: GhostTreeDirection | undefined
  disabled?: boolean
}

interface TreeListeners<
  Mode extends GhostTreeSelectionMode = 'single',
  Deselect extends boolean = false,
> {
  'onUpdate:modelValue'?: (value: GhostTreeModelValue<Mode, Deselect>) => void
  'onUpdate:expanded'?: (expanded: string[]) => void
  onSelect?: (payload: GhostTreeSelectPayload) => void
  onToggle?: (payload: GhostTreeTogglePayload) => void
}

const propOptions = {
  as: {
    type: [String, Object, Function] as PropType<GhostTreeElement>,
    default: 'ul',
  },
  selectionMode: {
    type: String as PropType<GhostTreeSelectionMode>,
    default: 'single',
  },
  modelValue: {
    type: [String, Array] as PropType<GhostTreeValue>,
    default: undefined,
  },
  defaultValue: {
    type: [String, Array] as PropType<GhostTreeValue>,
    default: undefined,
  },
  expanded: {
    type: Array as PropType<string[] | undefined>,
    default: undefined,
  },
  defaultExpanded: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
  allowDeselect: { type: Boolean, default: false },
  checkable: { type: Boolean, default: false },
  expandOnClick: { type: Boolean, default: true },
  loop: { type: Boolean, default: false },
  dir: {
    type: String as PropType<GhostTreeDirection | undefined>,
    default: undefined,
  },
  disabled: { type: Boolean, default: false },
} satisfies Record<keyof ThemedTreeProps, unknown>

const emits = {
  'update:modelValue': (value: GhostTreeValue) =>
    value === undefined || typeof value === 'string' || Array.isArray(value),
  'update:expanded': (expanded: string[]) => Array.isArray(expanded),
  select: (payload: GhostTreeSelectPayload) => typeof payload === 'object',
  toggle: (payload: GhostTreeTogglePayload) => typeof payload === 'object',
}

/*
 * `h(GhostTree<'multiple'>, …)` picks the mode directly instead of inferring
 * it. Without `selectionMode` the tree emits one string to an array handler, so
 * that instantiation must pass the prop. See the themed GhostSelect for why
 * this sits on the exported `$props` rather than the setup props.
 */
type ExplicitTreeArgProps<Mode extends GhostTreeSelectionMode> = [
  Mode,
] extends ['multiple']
  ? { selectionMode: 'multiple' }
  : unknown

// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode` and `allowDeselect`.
const Tree = Object.assign(
  defineComponent(
    <
      Mode extends GhostTreeSelectionMode = 'single',
      Deselect extends boolean = false,
    >(
      // Host attributes are type-only, so they stay fallthrough attributes.
      props: ThemedTreeProps<Mode, Deselect> &
        TreeListeners<Mode, Deselect> &
        GhostHostAttributes<'ul', 'dir' | 'onSelect' | 'onToggle'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostTreeExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
        focus(options?: FocusOptions) {
          inner.value?.focus(options)
        },
        blur() {
          inner.value?.blur()
        },
      } satisfies GhostTreeExposed)

      // `select` / `toggle` share names with native DOM events. Keeping their
      // forwarders out of the literal props object stops TypeScript from
      // resolving `h()` to the intrinsic-element overload.
      const semanticEventForwarders: Record<string, unknown> = {
        onSelect: (payload: GhostTreeSelectPayload) => {
          emit('select', payload)
        },
        onToggle: (payload: GhostTreeTogglePayload) => {
          emit('toggle', payload)
        },
      }

      return () =>
        h(
          GhostUnstyledTree as Component,
          {
            ...attrs,
            ...props,
            ref: inner,
            'data-themed': '',
            'onUpdate:modelValue': (
              next: GhostTreeModelValue<Mode, Deselect>,
            ) => {
              emit('update:modelValue', next)
            },
            'onUpdate:expanded': (next: string[]) => {
              emit('update:expanded', next)
            },
            ...semanticEventForwarders,
          },
          slots,
        )
    },
    { name: 'GhostTree', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostTree} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 * The generic construct signature lets the template checker infer the model type.
 */
export const GhostTree = Tree as (new <
  Mode extends GhostTreeSelectionMode = 'single',
  Deselect extends boolean = false,
>(
  ...args: ConstructorParameters<typeof Tree<Mode, Deselect>>
) => InstanceType<typeof Tree<Mode, Deselect>> &
  GhostTreeExposed & {
    $props: ExplicitTreeArgProps<Mode>
    $slots: { default?: (props: GhostTreeSlotProps) => unknown }
  }) &
  Pick<typeof Tree, 'props' | 'emits'>

export type {
  GhostTreeDirection,
  GhostTreeExposed,
  GhostTreeModelValue,
  GhostTreeSelectionMode,
  GhostTreeSelectPayload,
  GhostTreeSlotProps,
  GhostTreeTogglePayload,
  GhostTreeValue,
}
