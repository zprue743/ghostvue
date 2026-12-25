/**
 * What each choice control adds to `FormData` under its `name`. The browser
 * fixture (`/choice-forms.html`) and the published table in the form guide are
 * both compared with this list, so neither can drift from the other.
 */
export interface ChoiceFormEntries {
  /** Form id in the fixture, without the `form-` prefix. */
  id: string
  /** First cell of the published row. */
  label: string
  empty: string[]
  /** Entries for the value `a`. */
  one: string[]
  /** Entries after `b`, then `a`, were selected. Single controls hold `b`. */
  two: string[]
  /** Whether an empty control with `required` makes the form invalid. */
  requiredBlocks: boolean
  /** Whether the control can name an owner form elsewhere in the page. */
  external: boolean
}

export const choiceFormEntries: readonly ChoiceFormEntries[] = [
  {
    id: 'select',
    label: 'GhostSelect',
    empty: [''],
    one: ['a'],
    two: ['b'],
    requiredBlocks: true,
    external: true,
  },
  {
    id: 'select-multiple',
    label: 'GhostSelect multiple',
    empty: [],
    one: ['a'],
    two: ['b', 'a'],
    requiredBlocks: true,
    external: true,
  },
  {
    id: 'combobox',
    label: 'GhostCombobox',
    empty: [''],
    one: ['a'],
    two: ['b'],
    requiredBlocks: true,
    external: true,
  },
  {
    id: 'combobox-multiple',
    label: 'GhostCombobox multiple',
    empty: [''],
    one: ['a'],
    two: ['b', 'a'],
    requiredBlocks: true,
    external: true,
  },
  {
    id: 'checkbox-group',
    label: 'GhostCheckboxGroup',
    empty: [],
    one: ['a'],
    two: ['a', 'b'],
    requiredBlocks: false,
    external: false,
  },
  {
    id: 'radio-group',
    label: 'GhostRadioGroup',
    empty: [],
    one: ['a'],
    two: ['b'],
    requiredBlocks: true,
    external: false,
  },
  {
    id: 'switch',
    label: 'GhostSwitch',
    empty: [],
    one: ['on'],
    two: ['on'],
    requiredBlocks: false,
    external: true,
  },
]
