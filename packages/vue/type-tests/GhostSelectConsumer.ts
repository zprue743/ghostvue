import type {
  GhostSelectContext,
  GhostSelectMessages,
  GhostSelectModelValue,
  GhostSelectMultipleContext,
  GhostSelectSingleContext,
  GhostSelectValueInput,
  UseGhostSelectOptions,
} from '../src'
import { useGhostSelect } from '../src'

import { markUsed } from './mark-used'

// Default `Multiple = false` keeps the published scalar shapes.
const scalarInput: GhostSelectValueInput = 'a'
const arrayInput: GhostSelectValueInput<true> = Object.freeze(['a'])
const scalarEmit: GhostSelectModelValue = undefined
const arrayEmit: GhostSelectModelValue<true> = ['a']
// @ts-expect-error The default root is scalar.
const scalarRejectsArray: GhostSelectValueInput = ['a']
// @ts-expect-error A multiple root never emits undefined.
const arrayRejectsUndefined: GhostSelectModelValue<true> = undefined

const messages: GhostSelectMessages = {
  required: 'Pick one.',
  listSeparator: ' · ',
}

const singleOptions: UseGhostSelectOptions = {
  defaultValue: 'a',
  onValueChange: (next: string | undefined) => {
    markUsed(next)
  },
}
const multipleOptions: UseGhostSelectOptions<true> = {
  multiple: true,
  defaultValue: Object.freeze(['a']),
  onValueChange: (next: string[]) => {
    markUsed(next)
  },
}
// @ts-expect-error A multiple default is an array.
const badMultiple: UseGhostSelectOptions<true> = { defaultValue: 'a' }

function composables(): void {
  const single = useGhostSelect(singleOptions)
  single.selectedValue.value = 'a'
  single.selectedValue.value = undefined

  const multiple = useGhostSelect<true>(multipleOptions)
  const members: readonly string[] = multiple.selectedValue.value
  // @ts-expect-error The parent's array is never mutated in place.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  multiple.selectedValue.value.push('b')
  // @ts-expect-error Multiple writes go through select / replaceSelection.
  multiple.selectedValue.value = ['b']
  multiple.replaceSelection(Object.freeze(['b']))
  markUsed(members)
}

function contexts(ctx: GhostSelectContext): void {
  // Unnarrowed reads see both shapes.
  const read: string | readonly string[] | undefined = ctx.selectedValue.value
  ctx.select('a')
  // @ts-expect-error An unnarrowed write is rejected.
  ctx.selectedValue.value = 'a'
  // @ts-expect-error replaceSelection exists only on a multiple context.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  ctx.replaceSelection(['a'])

  if (ctx.multiple) {
    const multiple: GhostSelectMultipleContext = ctx
    multiple.replaceSelection(Object.freeze(['a']))
    // @ts-expect-error A multiple context rejects any assignment.
    multiple.selectedValue.value = 'bug'
    // @ts-expect-error The array is readonly.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    multiple.selectedValue.value.push('bug')
  } else {
    const single: GhostSelectSingleContext = ctx
    single.selectedValue.value = 'a'
    single.selectedValue.value = undefined
    // @ts-expect-error A single context rejects an array.
    single.selectedValue.value = ['bug']
  }
  markUsed(read)
}

markUsed(
  scalarInput,
  arrayInput,
  scalarEmit,
  arrayEmit,
  scalarRejectsArray,
  arrayRejectsUndefined,
  messages,
  badMultiple,
  composables,
  contexts,
)
