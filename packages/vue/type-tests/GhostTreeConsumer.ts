import { h } from 'vue'

import {
  useGhostTree,
  GhostTree,
  type GhostTreeGroupProps,
  type GhostTreeItemProps,
  type GhostTreeModelValue,
  type GhostTreeProps,
  type GhostTreeTriggerProps,
  type GhostTreeValue,
  type UseGhostTreeReturn,
} from '../src'

import { markUsed } from './mark-used'

const single = {
  modelValue: 'docs',
  defaultExpanded: ['docs'],
  allowDeselect: true,
} satisfies GhostTreeProps

const multiple = {
  selectionMode: 'multiple',
  modelValue: ['docs', 'src'],
  expanded: [],
  dir: 'rtl',
} satisfies GhostTreeProps

// GhostTree is a generic SFC (typed as a function), so its props are its
// first parameter rather than `InstanceType<typeof GhostTree>['$props']`.
const componentProps: NonNullable<Parameters<typeof GhostTree>[0]> = multiple

const item = { value: 'docs', textValue: 'Docs' } satisfies GhostTreeItemProps
const trigger = { action: 'toggle' } satisfies GhostTreeTriggerProps
const group = { disableAnimation: true } satisfies GhostTreeGroupProps

const engine: UseGhostTreeReturn = useGhostTree({
  selectionMode: 'multiple',
  onSelect: ({ value, selected }) => {
    const key: string = value
    const next: boolean = selected
    markUsed(key)
    markUsed(next)
  },
})

markUsed(single)
markUsed(componentProps)
markUsed(item)
markUsed(trigger)
markUsed(group)
markUsed(engine)

// @ts-expect-error GhostTreeItem requires a string value
const missingValue = { disabled: true } satisfies GhostTreeItemProps

// @ts-expect-error value is a string key, not a number
const numericValue = { value: 1 } satisfies GhostTreeItemProps

// @ts-expect-error selectionMode is a closed union
const rejectedMode = { selectionMode: 'range' } satisfies GhostTreeProps

// @ts-expect-error trigger action is a closed union
const rejectedAction = { action: 'open' } satisfies GhostTreeTriggerProps

// @ts-expect-error expanded holds string keys
const rejectedExpanded = { expanded: [1] } satisfies GhostTreeProps

markUsed(missingValue)
markUsed(numericValue)
markUsed(rejectedMode)
markUsed(rejectedAction)
markUsed(rejectedExpanded)

// The payload follows `selectionMode` and `allowDeselect`.
const one: GhostTreeModelValue = 'docs'
const deselected: GhostTreeModelValue<'single', true> = undefined
const many: GhostTreeModelValue<'multiple'> = ['docs']
const either: GhostTreeValue = {} as GhostTreeModelValue<
  'single' | 'multiple',
  boolean
>
// @ts-expect-error A single tree never emits an array.
const wrongOne: GhostTreeModelValue = ['docs']
// @ts-expect-error Without `allowDeselect` a tree never emits `undefined`.
const wrongEmpty: GhostTreeModelValue = undefined
// @ts-expect-error A multiple tree never emits one string.
const wrongMany: GhostTreeModelValue<'multiple'> = 'docs'

const multipleVNode = h(GhostTree<'multiple'>, {
  selectionMode: 'multiple',
  'onUpdate:modelValue': (value: string[]) => {
    markUsed(value)
  },
})

markUsed(one)
markUsed(deselected)
markUsed(many)
markUsed(either)
markUsed(wrongOne)
markUsed(wrongEmpty)
markUsed(wrongMany)
markUsed(multipleVNode)
