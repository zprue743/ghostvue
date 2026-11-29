import type {
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostCheckboxGroupContext,
  GhostCheckboxGroupEmits,
  GhostCheckboxGroupExposed,
  GhostCheckboxGroupProps,
  GhostCheckboxProps,
  UseGhostCheckboxGroupOptions,
} from '../src'

import { markUsed } from './mark-used'

type Choice = 'a' | 'b'

const validProps = {
  modelValue: ['a'] as readonly Choice[],
  defaultValue: ['b'] as readonly Choice[],
  name: 'choices',
  disabled: false,
  invalid: false,
  as: 'div',
} satisfies GhostCheckboxGroupProps<Choice>

const emits: GhostCheckboxGroupEmits<Choice> = {
  'update:modelValue': [['a', 'b']],
}

const options: UseGhostCheckboxGroupOptions<Choice> = {
  modelValue: () => ['a'] as readonly Choice[],
  defaultValue: ['b'] as readonly Choice[],
  onValueChange: (next: Choice[]) => {
    markUsed(next)
  },
}

type GroupComponentProps = Parameters<typeof GhostCheckboxGroup<Choice>>[0]

const componentProps: GroupComponentProps = validProps

markUsed(componentProps)
markUsed(emits)
markUsed(options)
markUsed(null as GhostCheckboxGroupContext<Choice> | null)
markUsed(null as GhostCheckboxGroupExposed | null)

const rejectedNumberModel = {
  // @ts-expect-error modelValue must be an array of TValue strings, not number[]
  modelValue: [1, 2],
} satisfies GhostCheckboxGroupProps<Choice>

const rejectedOutOfUnionDefault = {
  // @ts-expect-error defaultValue elements must belong to TValue
  defaultValue: ['c'],
} satisfies GhostCheckboxGroupProps<Choice>

const rejectedStandaloneArrayModel = {
  // @ts-expect-error standalone GhostCheckbox still rejects an array modelValue
  modelValue: ['a'],
} satisfies GhostCheckboxProps

type StandaloneCheckboxProps = InstanceType<typeof GhostCheckbox>['$props']
const standaloneOnUpdate: StandaloneCheckboxProps['onUpdate:modelValue'] = (
  value: boolean,
) => {
  markUsed(value)
}

markUsed(rejectedNumberModel)
markUsed(rejectedOutOfUnionDefault)
markUsed(rejectedStandaloneArrayModel)
markUsed(standaloneOnUpdate)
