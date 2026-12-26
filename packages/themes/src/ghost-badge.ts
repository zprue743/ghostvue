import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostBadge as GhostUnstyledBadge,
  GhostVisuallyHidden,
  type GhostBadgeExposed,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Visual treatment for the themed badge. Omitting it selects `soft`. */
export type GhostBadgeVariant = 'solid' | 'soft' | 'outline' | 'ghost'

/**
 * Semantic color intent, independent of {@link GhostBadgeVariant}. `success`
 * and `warning` exist on the components that report a status, such as Badge and
 * InlineAlert, and not on controls. They are color intents, not statuses; the
 * slot text still names the status.
 */
export type GhostBadgeTone =
  'accent' | 'neutral' | 'danger' | 'success' | 'warning'

/** Compact size. Omitting it selects `sm`. */
export type GhostBadgeSize = 'sm' | 'md'

const GhostBadgeComponent = defineComponent({
  name: 'GhostBadge',
  inheritAttrs: false,
  props: {
    variant: { type: String as PropType<GhostBadgeVariant>, default: 'soft' },
    tone: { type: String as PropType<GhostBadgeTone>, default: 'neutral' },
    size: { type: String as PropType<GhostBadgeSize>, default: 'sm' },
    dot: { type: Boolean, default: false },
  },
  setup(props, { slots, expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostBadgeExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostBadgeExposed)

    return () =>
      themedScope(
        GhostUnstyledBadge,
        {
          ref: inner,
          // CSS treats missing attributes as the defaults (soft / neutral / sm).
          'data-variant': props.variant === 'soft' ? undefined : props.variant,
          'data-tone': props.tone === 'neutral' ? undefined : props.tone,
          'data-size': props.size === 'sm' ? undefined : props.size,
          'data-dot': props.dot ? '' : undefined,
        },
        // The words of a dot are only for assistive technology. A dot without
        // any is decoration, so it stays empty.
        props.dot && slots['default']
          ? { default: () => h(GhostVisuallyHidden, null, slots) }
          : slots,
      )
  },
})

/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostBadge = GhostBadgeComponent as GhostThemedComponent<
  typeof GhostBadgeComponent,
  typeof GhostUnstyledBadge
>

export type { GhostBadgeExposed }
