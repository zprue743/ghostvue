import { h, mergeProps, type Component, type FunctionalComponent } from 'vue'

import {
  CalendarDate,
  CalendarDateTime,
  GhostButton,
  GhostCheckbox,
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDateTimePicker,
  GhostEditable,
  GhostFileUpload,
  GhostFileUploadTrigger,
  GhostInput,
  GhostMention,
  GhostMentionInput,
  GhostNumberInput,
  GhostPasswordInput,
  GhostPinInput,
  GhostRadioCard,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostRating,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSlider,
  GhostSwitch,
  GhostTagsInput,
  GhostTextarea,
  GhostTimePicker,
  GhostTimePickerInput,
  GhostTransfer,
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  Time,
} from '@ghostvue/vue'

/**
 * One submitting component of `/manifest-forms.html`. The spec compares what
 * each one does in a real form with the `form` record of its manifest.
 */
export interface ManifestFormCase {
  /** Component that takes the name, the value and the reset. */
  component: Component
  /** Props of every instance, such as an accessible name. */
  props?: Record<string, unknown>
  /** Default value, and another one that `v-model` starts with. */
  initial?: unknown
  other?: unknown
  /** Rendered with the `form` attribute when the case is one group item. */
  children?: FunctionalComponent<{ form?: string }>
}

const label = { 'aria-label': 'Control' }

const options = ['a', 'b']

const select: ManifestFormCase = {
  component: GhostSelect,
  initial: 'a',
  other: 'b',
  children: () => [
    h(GhostSelectTrigger, label, () => h(GhostSelectValue)),
    h(GhostSelectContent, null, () =>
      options.map((value) => h(GhostSelectOption, { value }, () => value)),
    ),
  ],
}

const combobox: ManifestFormCase = {
  component: GhostCombobox,
  initial: 'a',
  other: 'b',
  children: () => [
    h(GhostComboboxInput, label),
    h(GhostComboboxContent, null, () =>
      options.map((value) => h(GhostComboboxOption, { value }, () => value)),
    ),
  ],
}

const datePicker: ManifestFormCase = {
  component: GhostDatePicker,
  initial: new CalendarDate(2026, 1, 1),
  other: new CalendarDate(2026, 1, 2),
  children: () => h(GhostDatePickerInput, label),
}

const colorPicker: ManifestFormCase = {
  component: GhostColorPicker,
  initial: '#aa0000',
  other: '#0000aa',
  children: () => [
    h(GhostColorPickerTrigger, label),
    h(GhostColorPickerContent, null, () => h(GhostColorPickerPanel)),
  ],
}

const treeSelect: ManifestFormCase = {
  component: GhostTreeSelect,
  props: { items: options.map((value) => ({ value, label: value })) },
  initial: 'a',
  other: 'b',
  children: () => [h(GhostTreeSelectTrigger, label), h(GhostTreeSelectContent)],
}

/** The field takes the native attributes, and the root the value. */
const mentionInput: ManifestFormCase = {
  component: ((_, { attrs: { name, form, ...root } }) =>
    h(GhostMention, root, () =>
      h(GhostMentionInput, mergeProps(label, { name, form })),
    )) satisfies FunctionalComponent,
  initial: 'a',
  other: 'b',
}

/** `owner` is what gets the `form` attribute: the group, or each item. */
const group = (
  component: Component,
  item: Component,
  owner: 'group' | 'item',
): ManifestFormCase => ({
  component,
  props: label,
  initial: component === GhostCheckboxGroup ? ['a'] : 'a',
  other: component === GhostCheckboxGroup ? ['b'] : 'b',
  children: ({ form }) =>
    options.map((value) =>
      h(
        item,
        {
          value,
          'aria-label': value,
          ...(owner === 'item' ? { form } : {}),
        },
        () => value,
      ),
    ),
})

/**
 * Keys are component names. A key such as `GhostSelect multiple` covers an
 * `exceptions` entry whose `when` is the text after the name. Group items and
 * cards submit through their group.
 */
export const manifestFormCases: Readonly<Record<string, ManifestFormCase>> = {
  GhostButton: {
    component: GhostButton,
    props: { type: 'submit' },
    children: () => 'Send',
  },
  GhostCheckbox: {
    component: GhostCheckbox,
    props: label,
    initial: true,
    other: false,
  },
  GhostCheckboxCard: group(GhostCheckboxGroup, GhostCheckboxCard, 'item'),
  GhostCheckboxGroup: group(GhostCheckboxGroup, GhostCheckbox, 'group'),
  GhostColorPicker: colorPicker,
  GhostCombobox: combobox,
  GhostDatePicker: datePicker,
  GhostDateTimePicker: {
    component: GhostDateTimePicker as Component,
    initial: new CalendarDateTime(2026, 1, 1, 9),
    other: new CalendarDateTime(2026, 1, 2, 9),
    children: () => [
      h(GhostDatePickerInput, { 'aria-label': 'Date' }),
      h(GhostTimePickerInput, { 'aria-label': 'Time' }),
    ],
  },
  GhostEditable: {
    component: GhostEditable,
    props: { label: 'Control' },
    initial: 'a',
    other: 'b',
  },
  GhostFileUpload: {
    component: GhostFileUpload,
    initial: [new File(['a'], 'a.txt')],
    other: [new File(['b'], 'b.txt')],
    children: () => h(GhostFileUploadTrigger, null, () => 'Choose files'),
  },
  GhostInput: {
    component: GhostInput,
    props: label,
    initial: 'a',
    other: 'b',
  },
  GhostMentionInput: mentionInput,
  GhostNumberInput: {
    component: GhostNumberInput,
    props: label,
    initial: 1,
    other: 2,
  },
  GhostPasswordInput: {
    component: GhostPasswordInput,
    props: label,
    initial: 'a',
    other: 'b',
  },
  GhostPinInput: {
    component: GhostPinInput,
    props: { ...label, length: 2 },
    initial: '11',
    other: '22',
  },
  GhostRadioCard: group(GhostRadioGroup, GhostRadioCard, 'item'),
  GhostRadioGroup: group(GhostRadioGroup, GhostRadioGroupItem, 'group'),
  GhostRadioGroupItem: group(GhostRadioGroup, GhostRadioGroupItem, 'item'),
  GhostRating: { component: GhostRating, props: label, initial: 1, other: 2 },
  GhostSelect: select,
  'GhostSelect multiple': {
    ...select,
    props: { multiple: true },
    initial: ['a'],
    other: ['b'],
  },
  GhostSlider: { component: GhostSlider, props: label, initial: 1, other: 2 },
  GhostSwitch: {
    component: GhostSwitch,
    props: label,
    initial: true,
    other: false,
  },
  GhostTagsInput: {
    component: GhostTagsInput,
    props: label,
    initial: ['a'],
    other: ['b'],
  },
  GhostTextarea: {
    component: GhostTextarea,
    props: label,
    initial: 'a',
    other: 'b',
  },
  GhostTimePicker: {
    component: GhostTimePicker,
    initial: new Time(9),
    other: new Time(10),
    children: () => h(GhostTimePickerInput, label),
  },
  GhostTransfer: {
    component: GhostTransfer,
    props: {
      ...label,
      items: options.map((value) => ({ value, label: value })),
    },
    initial: ['a'],
    other: ['b'],
  },
  GhostTreeSelect: treeSelect,
}
