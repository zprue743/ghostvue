import { h, ref } from 'vue'

import {
  GhostSlider,
  type GhostSliderExposed,
  type GhostSliderModelValue,
  type GhostSliderProps,
  type GhostSliderValue,
} from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  'aria-label': 'Budget',
  class: 'filter',
  id: 'budget',
  onFocus() {
    return undefined
  },
} satisfies GhostSliderProps

// GhostSlider is a generic SFC (typed as a function), so its props are its
// first parameter rather than `InstanceType<typeof GhostSlider>['$props']`.
const componentProps: NonNullable<Parameters<typeof GhostSlider>[0]> =
  nativeProps

// Template refs use the documented exposed type.
const sliderRef = ref<GhostSliderExposed | null>(null)

// The payload follows `range`; the conditional distributes over `boolean`.
const single: GhostSliderModelValue = 40
const pair: GhostSliderModelValue<true> = [20, 80]
const either: GhostSliderValue = {} as GhostSliderModelValue<boolean>
// @ts-expect-error A single slider never emits a tuple.
const wrongSingle: GhostSliderModelValue = [20, 80]
// @ts-expect-error A range slider never emits a number.
const wrongPair: GhostSliderModelValue<true> = 40

// `h()` sees a generic SFC through its constraint, so without a type argument
// the handler gets the `GhostSliderValue` union. An instantiation expression
// picks the mode, as `h(GhostSelect<false>, …)` does for Select.
const singleVNode = h(GhostSlider<false>, {
  'onUpdate:modelValue': (value: number) => {
    markUsed(value)
  },
})
const rangeVNode = h(GhostSlider<true>, {
  range: true,
  'onUpdate:modelValue': (value: readonly [number, number]) => {
    markUsed(value)
  },
})
const onVolume = (value: number): void => {
  markUsed(value)
}
const rangeVNodeWithNumberHandler = h(GhostSlider<true>, {
  range: true,
  // @ts-expect-error A range slider's handler must accept the tuple.
  'onUpdate:modelValue': onVolume,
})
const wideVNode = h(GhostSlider, {
  range: true,
  'onUpdate:modelValue': (value: GhostSliderValue) => {
    markUsed(value)
  },
})

markUsed(
  componentProps,
  sliderRef,
  single,
  pair,
  either,
  wrongSingle,
  wrongPair,
  singleVNode,
  rangeVNode,
  rangeVNodeWithNumberHandler,
  wideVNode,
)
