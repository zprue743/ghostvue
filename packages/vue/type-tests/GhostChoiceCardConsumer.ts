import type {
  GhostCheckboxCardExposed,
  GhostCheckboxCardProps,
  GhostRadioCardExposed,
  GhostRadioCardProps,
} from '../src'

import { markUsed } from './mark-used'

const radioProps = {
  value: 'ocean',
  disabled: true,
} satisfies GhostRadioCardProps

const checkboxProps = { value: 'parking' } satisfies GhostCheckboxCardProps

// @ts-expect-error value is required
const missingValue: GhostRadioCardProps = { disabled: true }

const rejectedValue = {
  // @ts-expect-error value is a string, not a number
  value: 3,
} satisfies GhostCheckboxCardProps

declare const radioCard: GhostRadioCardExposed
declare const checkboxCard: GhostCheckboxCardExposed

const radioRoot: HTMLLabelElement | null = radioCard.element
const checkboxInput: HTMLInputElement | null = checkboxCard.inputElement
// @ts-expect-error the card root is a label, not the input
const wrongRoot: HTMLInputElement | null = radioCard.element

markUsed(radioProps, checkboxProps, missingValue, rejectedValue)
markUsed(radioRoot, checkboxInput, wrongRoot)
