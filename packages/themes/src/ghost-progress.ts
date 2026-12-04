import { defineComponent, h, type PropType } from 'vue'

import { GhostProgress as GhostUnstyledProgress } from '@ghostvue/vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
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
      type: Number as PropType<number | null>,
      default: undefined,
    },
    max: { type: Number, default: 100 },
    label: { type: String, default: undefined },
    valueText: { type: String, default: undefined },
    tone: { type: String as PropType<GhostProgressTone>, default: 'accent' },
    size: { type: String as PropType<GhostProgressSize>, default: 'md' },
  },
  setup(props, { attrs }) {
    const scopeAttrs = useConsumerScopeAttrs()
    return () =>
      h('span', { class: 'ghost-themed-scope' }, [
        h(GhostUnstyledProgress, {
          ...attrs,
          ...scopeAttrs(),
          // Omit unset optionals so exactOptionalPropertyTypes stays satisfied
          // and `null` still reaches the unstyled indeterminate fallback.
          ...(props.value === undefined ? {} : { value: props.value }),
          max: props.max,
          ...(props.label ? { label: props.label } : {}),
          ...(props.valueText ? { valueText: props.valueText } : {}),
          // CSS treats missing attributes as the defaults (accent / md).
          'data-tone': props.tone === 'accent' ? undefined : props.tone,
          'data-size': props.size === 'md' ? undefined : props.size,
        }),
      ])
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
