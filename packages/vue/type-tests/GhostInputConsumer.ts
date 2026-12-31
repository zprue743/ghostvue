import type { GhostInput, GhostInputProps } from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  'aria-describedby': 'search-help',
  'aria-label': 'Search reports',
  autocomplete: 'off',
  autofocus: true,
  form: 'filters-form',
  inputmode: 'search',
  maxlength: 80,
  name: 'q',
  onInput: (event: Event) => {
    event.preventDefault()
  },
  pattern: '[a-z]+',
  placeholder: 'Search',
  spellcheck: false,
  type: 'search',
} satisfies GhostInputProps

const controlled = {
  modelValue: 'forecast',
} satisfies GhostInputProps

const uncontrolled = {
  defaultValue: 'archive',
} satisfies GhostInputProps

const date = {
  max: '2026-12-31',
  min: '2026-01-01',
  modelValue: '2026-03-15',
  type: 'date',
} satisfies GhostInputProps

const componentProps: InstanceType<typeof GhostInput>['$props'] = nativeProps

markUsed(componentProps)
markUsed(controlled)
markUsed(date)
markUsed(uncontrolled)

// @ts-expect-error modelValue must be string for text-like inputs
const rejectedModelType = { modelValue: false } satisfies GhostInputProps

markUsed(rejectedModelType)

// @ts-expect-error the other date and time types are out of scope
const rejectedType = { type: 'month' } satisfies GhostInputProps

markUsed(rejectedType)
