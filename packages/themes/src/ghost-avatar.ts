import { defineComponent, ref, type PropType } from 'vue'

import {
  GhostAvatar as GhostUnstyledAvatar,
  type GhostAvatarExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Square avatar dimensions. Omitting selects `md`. */
export type GhostAvatarSize = 'sm' | 'md' | 'lg'

const GhostAvatarComponent = defineComponent({
  name: 'GhostAvatar',
  inheritAttrs: false,
  props: {
    src: { type: String as PropType<string | undefined>, default: undefined },
    alt: { type: String as PropType<string | undefined>, default: undefined },
    name: { type: String as PropType<string | undefined>, default: undefined },
    as: { type: String as PropType<'span' | 'div'>, default: 'span' },
    size: { type: String as PropType<GhostAvatarSize>, default: 'md' },
  },
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostAvatarExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostAvatarExposed)

    return () => {
      const avatarProps = {
        ref: inner,
        as: props.as,
        'data-size': props.size === 'md' ? undefined : props.size,
        ...(props.src !== undefined ? { src: props.src } : {}),
        ...(props.alt !== undefined ? { alt: props.alt } : {}),
        ...(props.name !== undefined ? { name: props.name } : {}),
      }

      return themedScope(GhostUnstyledAvatar, avatarProps, slots)
    }
  },
})

/**
 * Themed wrapper: `data-size` hooks and scoped CSS. Behavior stays on the
 * unstyled primitive; native attrs fall through.
 */
export const GhostAvatar = GhostAvatarComponent as GhostThemedComponent<
  typeof GhostAvatarComponent,
  typeof GhostUnstyledAvatar
>

export type { GhostAvatarExposed }
