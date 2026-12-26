import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostAvatarGroup as GhostUnstyledAvatarGroup,
  GhostVisuallyHidden,
  type GhostAvatarGroupExposed,
  type GhostAvatarGroupItem,
  type GhostAvatarGroupItemSlotProps,
  type GhostAvatarGroupMessages,
  type GhostAvatarGroupProps,
  type GhostAvatarGroupSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { GhostAvatar, type GhostAvatarSize } from './ghost-avatar'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const propOptions = {
  items: {
    type: Array as PropType<readonly GhostAvatarGroupItem[]>,
    required: true as const,
  },
  max: { type: Number as PropType<number | undefined>, default: undefined },
  total: { type: Number as PropType<number | undefined>, default: undefined },
  messages: {
    type: Object as PropType<Partial<GhostAvatarGroupMessages>>,
    default: () => ({}),
  },
  size: { type: String as PropType<GhostAvatarSize>, default: 'md' },
}

export interface GhostThemedAvatarGroupProps<
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
> extends GhostAvatarGroupProps<TItem> {
  /** Size of the default avatars and of the count. Omitting it selects `md`. */
  size?: GhostAvatarSize
}

// Vue infers the item type from setup. The runtime prop options are attached
// because a function component signature carries none.
const AvatarGroup = Object.assign(
  defineComponent(
    <TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem>(
      props: GhostThemedAvatarGroupProps<TItem> & GhostHostAttributes<'ul'>,
      { slots, expose }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('contents')
      const inner = shallowRef<GhostAvatarGroupExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
      } satisfies GhostAvatarGroupExposed)

      const defaultItem = ({ item }: GhostAvatarGroupItemSlotProps) => [
        h(GhostAvatar, {
          name: item.name,
          src: item.src,
          size: props.size ?? 'md',
          'aria-hidden': 'true',
        }),
        h(GhostVisuallyHidden, null, () => item.name),
      ]

      return () =>
        themedScope(
          GhostUnstyledAvatarGroup,
          {
            ref: inner,
            items: props.items,
            max: props.max,
            total: props.total,
            messages: props.messages,
            'data-size': props.size === 'md' ? undefined : props.size,
          },
          { overflow: slots['overflow'], item: slots['item'] ?? defaultItem },
        )
    },
    { name: 'GhostAvatarGroup', inheritAttrs: false },
  ),
  { props: propOptions },
)

/**
 * Themed avatar group: overlapping themed avatars with a ring in the color of
 * the surface behind them.
 */
export const GhostAvatarGroup = AvatarGroup as (new <
  TItem extends GhostAvatarGroupItem = GhostAvatarGroupItem,
>(
  ...args: ConstructorParameters<typeof AvatarGroup<TItem>>
) => InstanceType<typeof AvatarGroup<TItem>> &
  GhostAvatarGroupExposed & { $slots: GhostAvatarGroupSlots<TItem> }) &
  Pick<typeof AvatarGroup, 'props'>

export type { GhostAvatarGroupExposed }
