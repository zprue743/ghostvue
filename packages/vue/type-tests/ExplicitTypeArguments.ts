// Render functions that pick the type arguments of a headless component
// directly. A type argument that narrows the `update:modelValue`
// payload must come with the prop that makes the component emit it, because
// templates infer the argument from that prop and `h()` does not. Each
// `@ts-expect-error` row omits that prop, so it must keep failing. Mirrors
// `packages/themes/type-tests-strict/ExplicitTypeArguments.ts`.
import { h } from 'vue'

import {
  GhostAccordion,
  GhostCalendar,
  GhostCombobox,
  GhostDatePicker,
  GhostSelect,
  GhostSlider,
  GhostToggleGroup,
  GhostTree,
} from '../src'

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

// A mode other than `'single'` needs `selectionMode`.
const manyPaths = h(GhostTree<'multiple'>, {
  selectionMode: 'multiple',
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostTree<'multiple'>` needs `selectionMode`.
const onePathAsMany = h(GhostTree<'multiple'>, {
  'onUpdate:modelValue': onLabels,
})
const stay = h(GhostCalendar<'range'>, { selectionMode: 'range' })
// @ts-expect-error `GhostCalendar<'range'>` needs `selectionMode`.
const dayAsStay = h(GhostCalendar<'range'>, {})
const daysOff = h(GhostCalendar<'multiple'>, { selectionMode: 'multiple' })
// @ts-expect-error `GhostCalendar<'multiple'>` needs `selectionMode`.
const dayAsDaysOff = h(GhostCalendar<'multiple'>, {})
const pickedStay = h(GhostDatePicker<'range'>, { selectionMode: 'range' })
// @ts-expect-error `GhostDatePicker<'range'>` needs `selectionMode`.
const pickedDayAsStay = h(GhostDatePicker<'range'>, {})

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
const onePath = h(GhostTree<'single'>, {})
const eitherTree = h(GhostTree<'single' | 'multiple'>, {})
const oneDay = h(GhostCalendar<'single'>, {})
const pickedDay = h(GhostDatePicker<'single'>, {})
const inferredTree = h(GhostTree, { selectionMode: 'multiple' })
const bareTree = h(GhostTree)
const bareCalendar = h(GhostCalendar)
const barePicker = h(GhostDatePicker)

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

// `type="multiple"` is what makes a toggle group or an accordion emit an array.
const marks = h(GhostToggleGroup<'multiple'>, {
  type: 'multiple',
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostToggleGroup<'multiple'>` needs `type`.
const markAsMarks = h(GhostToggleGroup<'multiple'>, {})
const panels = h(GhostAccordion<'multiple'>, {
  type: 'multiple',
  'onUpdate:modelValue': onLabels,
})
// @ts-expect-error `GhostAccordion<'multiple'>` needs `type`.
const panelAsPanels = h(GhostAccordion<'multiple'>, {})
const inferredToggleGroup = h(GhostToggleGroup, { type: 'multiple' })
const inferredAccordion = h(GhostAccordion, { type: 'multiple' })

markUsed(
  marks,
  markAsMarks,
  panels,
  panelAsPanels,
  inferredToggleGroup,
  inferredAccordion,

  manyPaths,
  onePathAsMany,
  stay,
  dayAsStay,
  daysOff,
  dayAsDaysOff,
  pickedStay,
  pickedDayAsStay,
  onePath,
  eitherTree,
  oneDay,
  pickedDay,
  inferredTree,
  bareTree,
  bareCalendar,
  barePicker,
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
