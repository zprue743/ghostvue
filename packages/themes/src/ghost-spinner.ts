import { defineComponent, type PropType } from 'vue'

import { GhostSpinner as GhostUnstyledSpinner } from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Semantic color intent. Omitting it selects `accent`. */
export type GhostSpinnerTone = 'accent' | 'neutral' | 'danger'

/** Visual size. Omitting it selects `md`. */
export type GhostSpinnerSize = 'sm' | 'md' | 'lg'

const GhostSpinnerComponent = defineComponent({
  name: 'GhostSpinner',
  inheritAttrs: false,
  props: {
    label: { type: String, default: 'Loading' },
    tone: { type: String as PropType<GhostSpinnerTone>, default: 'accent' },
    size: { type: String as PropType<GhostSpinnerSize>, default: 'md' },
  },
  setup(props) {
    const themedScope = useThemedScopeWrapper('contents')
    return () =>
      themedScope(GhostUnstyledSpinner, {
        label: props.label,
        // CSS treats missing attributes as the defaults (accent / md).
        'data-tone': props.tone === 'accent' ? undefined : props.tone,
        'data-size': props.size === 'md' ? undefined : props.size,
      })
  },
})

/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostSpinner = GhostSpinnerComponent as GhostThemedComponent<
  typeof GhostSpinnerComponent,
  typeof GhostUnstyledSpinner
>
