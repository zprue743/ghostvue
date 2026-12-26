import { defineComponent, type PropType } from 'vue'

import {
  GhostProgress as GhostUnstyledProgress,
  useGhostProgress,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/**
 * Semantic color intent. Omitting it selects `accent`. `success` and `warning`
 * fill with the status tokens, as on `GhostBadge`; there is no `info`. Color
 * is not the only cue: with a status tone, the label, `valueText`, or linked
 * visible copy must say the status in text.
 */
export type GhostProgressTone =
  'accent' | 'neutral' | 'danger' | 'success' | 'warning'

/** Track thickness. Omitting it selects `md`. */
export type GhostProgressSize = 'sm' | 'md' | 'lg'

const GhostProgressComponent = defineComponent({
  name: 'GhostProgress',
  inheritAttrs: false,
  props: {
    value: {
      type: Number as PropType<number | null | undefined>,
      default: undefined,
    },
    max: { type: Number, default: 100 },
    label: { type: String as PropType<string | undefined>, default: undefined },
    valueText: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    tone: { type: String as PropType<GhostProgressTone>, default: 'accent' },
    size: { type: String as PropType<GhostProgressSize>, default: 'md' },
    /**
     * Moves the fill while work continues between value updates. Visual only:
     * the label, `valueText`, or nearby copy still has to say what is
     * happening. No effect while the bar is indeterminate or complete.
     */
    active: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    // The headless clamping rules decide what counts as complete.
    const { percent } = useGhostProgress({
      value: () => props.value,
      max: () => props.max,
    })
    return () =>
      themedScope(
        GhostUnstyledProgress,
        {
          // Omit unset optionals so exactOptionalPropertyTypes stays satisfied
          // and `null` still reaches the unstyled indeterminate fallback.
          ...(props.value === undefined ? {} : { value: props.value }),
          max: props.max,
          ...(props.label ? { label: props.label } : {}),
          ...(props.valueText ? { valueText: props.valueText } : {}),
          // CSS treats missing attributes as the defaults (accent / md).
          'data-tone': props.tone === 'accent' ? undefined : props.tone,
          'data-size': props.size === 'md' ? undefined : props.size,
          'data-active':
            props.active && percent.value !== null && percent.value < 100
              ? ''
              : undefined,
        },
        slots,
      )
  },
})

/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostProgress = GhostProgressComponent as GhostThemedComponent<
  typeof GhostProgressComponent,
  typeof GhostUnstyledProgress
>
