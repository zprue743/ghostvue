// Render functions that pick the headless GhostSelect, GhostSlider or GhostCombobox type
// arguments directly. A type argument that narrows the `update:modelValue`
// payload must come with the prop that makes the component emit it, because
// templates infer the argument from that prop and `h()` does not. Each
// `@ts-expect-error` row omits that prop, so it must keep failing. Mirrors
// `packages/themes/type-tests-strict/ExplicitTypeArguments.ts`.
import { h } from 'vue'

import { GhostCombobox, GhostSelect, GhostSlider } from '../src'

import { markUsed } from './mark-used'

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
const seeded = h(GhostSelect<false, string>, {
  name: 'region',
  defaultValue: 'us-east',
  'onUpdate:modelValue': onRegion,
})
// @ts-expect-error `GhostSelect<false, string>` needs a string `defaultValue`.
const unseeded = h(GhostSelect<false, string>, { name: 'region' })

// `GhostSelect<true>` emits `string[]` only in multiple mode.
const multiple = h(GhostSelect<true>, {
  multiple: true,
  name: 'labels',
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostSelect<true>` needs `multiple`.
const scalarAsMultiple = h(GhostSelect<true>, { name: 'labels' })
// @ts-expect-error `GhostSelect<true>` needs `multiple: true`, not `false`.
const falseAsMultiple = h(GhostSelect<true>, { multiple: false })

// `GhostSlider<true>` emits a tuple only when `range` is set.
const range = h(GhostSlider<true>, {
  range: true,
  'onUpdate:modelValue': onBounds,
})
// @ts-expect-error `GhostSlider<true>` needs `range`.
const singleAsRange = h(GhostSlider<true>, {})

// `GhostCombobox<true>` emits `string[]` only with `multiple`.
const people = h(GhostCombobox<true>, {
  multiple: true,
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostCombobox<true>` needs `multiple`.
const personAsPeople = h(GhostCombobox<true>, {})

// Type arguments that do not narrow the payload add no requirement.
const scalar = h(GhostSelect<false>, { name: 'region' })
const eitherMode = h(GhostSelect<boolean>, { name: 'labels' })
const optionalSeed = h(GhostSelect<false, string | undefined>, {
  name: 'region',
})
const multipleSeed = h(GhostSelect<true, readonly string[]>, {
  multiple: true,
  defaultValue: ['bug'],
})
const single = h(GhostSlider<false>, {})
const eitherShape = h(GhostSlider<boolean>, {})
const person = h(GhostCombobox<false>, {})
const personOrPeople = h(GhostCombobox<boolean>, {})
const inferredCombobox = h(GhostCombobox, { multiple: true })
const bareCombobox = h(GhostCombobox)
const inferredSelect = h(GhostSelect, { defaultValue: 'us-east' })
const inferredSlider = h(GhostSlider, { range: true })
const bareSelect = h(GhostSelect)
const bareSlider = h(GhostSlider)

// The props type still resolves through the re-typed export.
const sliderProps: NonNullable<Parameters<typeof GhostSlider>[0]> = {
  min: 0,
  max: 10,
}
const comboboxProps: NonNullable<Parameters<typeof GhostCombobox>[0]> = {
  name: 'person',
}
const selectProps: NonNullable<Parameters<typeof GhostSelect>[0]> = {
  name: 'region',
}

markUsed(
  people,
  personAsPeople,
  person,
  personOrPeople,
  inferredCombobox,
  bareCombobox,
  comboboxProps,
  seeded,
  unseeded,
  multiple,
  scalarAsMultiple,
  falseAsMultiple,
  range,
  singleAsRange,
  scalar,
  eitherMode,
  optionalSeed,
  multipleSeed,
  single,
  eitherShape,
  inferredSelect,
  inferredSlider,
  bareSelect,
  bareSlider,
  sliderProps,
  selectProps,
)
