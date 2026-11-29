import type { GhostNumberInput, GhostNumberInputProps } from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  'aria-describedby': 'amount-help',
  'aria-label': 'Line items',
  autocomplete: 'off',
  name: 'amount',
  onBlur: (event: FocusEvent) => {
    event.preventDefault()
  },
  placeholder: '0',
  inputmode: 'decimal',
} satisfies GhostNumberInputProps

const componentProps: InstanceType<typeof GhostNumberInput>['$props'] =
  nativeProps

markUsed(componentProps)
