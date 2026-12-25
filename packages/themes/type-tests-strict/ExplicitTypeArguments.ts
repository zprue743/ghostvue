// Render functions that pick the themed GhostSelect, GhostSlider or GhostCombobox type
// arguments directly. A type argument that narrows the `update:modelValue`
// payload must come with the prop that makes the component emit it, because
// templates infer the argument from that prop and `h()` does not. Each
// `@ts-expect-error` row omits that prop, so it must keep failing.
import { h } from 'vue'

import { GhostCombobox, GhostSelect, GhostSlider } from '../src/components'

function onRegion(value: string): string {
  return value
}

function onLabels(value: string[]): string[] {
  return value
}

function onBounds(value: readonly [number, number]): readonly [number, number] {
  return value
}

// A string `defaultValue` narrows the scalar payload to `string`. Without it a
// native form reset emits `undefined`.
export const seeded = h(GhostSelect<false, string>, {
  name: 'region',
  defaultValue: 'us-east',
  'onUpdate:modelValue': onRegion,
})
// @ts-expect-error `GhostSelect<false, string>` needs a string `defaultValue`.
export const unseeded = h(GhostSelect<false, string>, { name: 'region' })

// `GhostSelect<true>` emits `string[]` only in multiple mode.
export const multiple = h(GhostSelect<true>, {
  multiple: true,
  name: 'labels',
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostSelect<true>` needs `multiple`.
export const scalarAsMultiple = h(GhostSelect<true>, { name: 'labels' })

// `GhostSlider<true>` emits a tuple only when `range` is set.
export const range = h(GhostSlider<true>, {
  range: true,
  'onUpdate:modelValue': onBounds,
})
// @ts-expect-error `GhostSlider<true>` needs `range`.
export const singleAsRange = h(GhostSlider<true>, {})

// `GhostCombobox<true>` emits `string[]` only with `multiple`.
export const people = h(GhostCombobox<true>, {
  multiple: true,
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostCombobox<true>` needs `multiple`.
export const personAsPeople = h(GhostCombobox<true>, {})

// Type arguments that do not narrow the payload add no requirement.
export const scalar = h(GhostSelect<false>, { name: 'region' })
export const eitherMode = h(GhostSelect<boolean>, { name: 'labels' })
export const optionalSeed = h(GhostSelect<false, string | undefined>, {
  name: 'region',
})
export const single = h(GhostSlider<false>, {})
export const eitherShape = h(GhostSlider<boolean>, {})
export const person = h(GhostCombobox<false>, {})
export const personOrPeople = h(GhostCombobox<boolean>, {})
export const inferredCombobox = h(GhostCombobox, { multiple: true })
export const inferredSelect = h(GhostSelect, { defaultValue: 'us-east' })
export const inferredSlider = h(GhostSlider, { range: true })
