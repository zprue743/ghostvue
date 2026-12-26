import { defineComponent, shallowRef, type PropType } from 'vue'

import {
  GhostMeter as GhostUnstyledMeter,
  type GhostMeterExposed,
  type GhostMeterProps,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Track thickness. Omitting it selects `md`. */
export type GhostMeterSize = 'sm' | 'md' | 'lg'

const optionalNumber = {
  type: Number as PropType<number | undefined>,
  default: undefined,
}

const GhostMeterComponent = defineComponent({
  name: 'GhostMeter',
  inheritAttrs: false,
  props: {
    value: { type: Number, required: true },
    min: { type: Number, default: 0 },
    max: { type: Number, default: 100 },
    low: optionalNumber,
    high: optionalNumber,
    optimum: optionalNumber,
    valueText: {
      type: [String, Function] as PropType<GhostMeterProps['valueText']>,
      default: undefined,
    },
    size: { type: String as PropType<GhostMeterSize>, default: 'md' },
  },
  setup(props, { expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostMeterExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostMeterExposed)

    return () =>
      themedScope(GhostUnstyledMeter, {
        ref: inner,
        value: props.value,
        min: props.min,
        max: props.max,
        low: props.low,
        high: props.high,
        optimum: props.optimum,
        valueText: props.valueText,
        // CSS treats a missing attribute as the default.
        'data-size': props.size === 'md' ? undefined : props.size,
      })
  },
})

/**
 * Themed meter: the track and thickness of `GhostProgress`, with a fill that
 * follows the level. Behavior stays on the unstyled component.
 */
export const GhostMeter = GhostMeterComponent as GhostThemedComponent<
  typeof GhostMeterComponent,
  typeof GhostUnstyledMeter
>

export type { GhostMeterExposed }
