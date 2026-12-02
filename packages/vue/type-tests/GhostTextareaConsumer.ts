import type { GhostTextarea, GhostTextareaProps } from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  autocomplete: 'off',
  autofocus: true,
  cols: 40,
  disabled: false,
  form: 'profile-form',
  maxlength: 400,
  name: 'bio',
  onInput: (event: Event) => {
    event.preventDefault()
  },
  placeholder: 'About you',
  readonly: false,
  required: true,
  rows: 4,
  wrap: 'soft',
} satisfies GhostTextareaProps

const controlled = {
  modelValue: 'Draft notes',
} satisfies GhostTextareaProps

const uncontrolled = {
  defaultValue: 'Seed copy',
} satisfies GhostTextareaProps

const componentProps: InstanceType<typeof GhostTextarea>['$props'] = nativeProps

markUsed(componentProps)
markUsed(controlled)
markUsed(uncontrolled)

// @ts-expect-error modelValue must be string
const rejectedModelType = { modelValue: 12 } satisfies GhostTextareaProps

markUsed(rejectedModelType)

const composer = {
  submitOnEnter: true,
  enterkeyhint: 'send',
  onKeydown: (event: KeyboardEvent) => {
    markUsed(event.key)
  },
} satisfies GhostTextareaProps

markUsed(composer)

const rejectedSubmitOnEnter: GhostTextareaProps = {
  // @ts-expect-error submitOnEnter is a boolean
  submitOnEnter: 'yes',
}

markUsed(rejectedSubmitOnEnter)
