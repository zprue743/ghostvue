import { expectTypeOf } from 'vitest'

import type {
  GhostContextMenuCheckboxItem,
  GhostDropdownMenuCheckboxItem,
  GhostMenubarCheckboxItem,
} from '../src'

import { markUsed } from './mark-used'

type DropdownProps = InstanceType<
  typeof GhostDropdownMenuCheckboxItem
>['$props']
type ContextProps = InstanceType<typeof GhostContextMenuCheckboxItem>['$props']
type MenubarProps = InstanceType<typeof GhostMenubarCheckboxItem>['$props']

// Plain `v-model` compiles to `modelValue` + `onUpdate:modelValue`; both must be
// declared so the binding is typed instead of falling through as an attribute.
const plainModel = {
  modelValue: true,
  'onUpdate:modelValue': (checked: boolean) => {
    markUsed(checked)
  },
}

const namedModel = {
  checked: true,
  'onUpdate:checked': (checked: boolean) => {
    markUsed(checked)
  },
}

const dropdownPlain: DropdownProps = plainModel
const contextPlain: ContextProps = plainModel
const menubarPlain: MenubarProps = plainModel
const dropdownNamed: DropdownProps = namedModel
const contextNamed: ContextProps = namedModel
const menubarNamed: MenubarProps = namedModel

expectTypeOf<DropdownProps['modelValue']>().toEqualTypeOf<boolean | undefined>()
expectTypeOf<ContextProps['modelValue']>().toEqualTypeOf<boolean | undefined>()
expectTypeOf<MenubarProps['modelValue']>().toEqualTypeOf<boolean | undefined>()

markUsed(dropdownPlain)
markUsed(contextPlain)
markUsed(menubarPlain)
markUsed(dropdownNamed)
markUsed(contextNamed)
markUsed(menubarNamed)

// @ts-expect-error modelValue must be boolean
const rejectedDropdown: DropdownProps = { modelValue: 'yes' }
// @ts-expect-error modelValue must be boolean
const rejectedContext: ContextProps = { modelValue: 'yes' }
// @ts-expect-error modelValue must be boolean
const rejectedMenubar: MenubarProps = { modelValue: 'yes' }

markUsed(rejectedDropdown)
markUsed(rejectedContext)
markUsed(rejectedMenubar)
