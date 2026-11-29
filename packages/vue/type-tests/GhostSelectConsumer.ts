import { ref, type Ref } from 'vue'

import {
  useGhostSelect,
  type GhostSelectContext,
  type GhostSelectModelValue,
  type GhostSelectValueInput,
} from '../src'

import { markUsed } from './mark-used'

// Scalar composable (default Multiple = false).
const single = useGhostSelect({ name: 'region', defaultValue: 'us-east' })
const singleRef: Ref<string | undefined> = single.selectedValue
singleRef.value = 'eu-west'
singleRef.value = undefined
// @ts-expect-error scalar selectedValue rejects arrays
singleRef.value = ['us-east']

// Multiple composable via literal option and explicit generic parameter.
const multiInferred = useGhostSelect({
  multiple: true,
  defaultValue: Object.freeze(['bug']),
})
const multiExplicit = useGhostSelect<true>({ multiple: true, name: 'labels' })
// @ts-expect-error A type argument cannot activate multiple mode at runtime.
useGhostSelect<true>({ name: 'labels' })
// @ts-expect-error The no-options call always creates a scalar select.
useGhostSelect<true>()
// @ts-expect-error An absent runtime flag cannot produce an array model.
useGhostSelect<true>({ multiple: () => undefined })
// @ts-expect-error An explicit array mode rejects a false runtime flag.
useGhostSelect<true>({ multiple: false })
useGhostSelect()
const multiVal: readonly string[] = multiInferred.selectedValue.value
multiExplicit.replaceSelection(Object.freeze(['bug', 'docs']))

// @ts-expect-error multiple selectedValue is readonly
multiExplicit.selectedValue.value = ['bug']

// Helper type assertions.
const scalarInput: GhostSelectValueInput = 'us-east'
const multiInput: GhostSelectValueInput<true> = ['bug'] as const
const scalarModel: GhostSelectModelValue = undefined
const multiModel: GhostSelectModelValue<true> = ['bug']

// Discriminated GhostSelectContext (S6 revision).
declare const ctx: GhostSelectContext

// Unnarrowed reads widen to the union; unnarrowed writes and replaceSelection fail.
const unnarrowedRead: string | readonly string[] | undefined =
  ctx.selectedValue.value
const unnarrowedValues: readonly string[] = ctx.selectedValues.value
ctx.select('bug')

// @ts-expect-error unnarrowed selectedValue assignment is rejected
ctx.selectedValue.value = 'a'

if (ctx.multiple) {
  ctx.replaceSelection(Object.freeze(['bug', 'docs']))
  // @ts-expect-error multiple context selectedValue cannot be assigned a string (TS2540)
  ctx.selectedValue.value = 'bug'
  // @ts-expect-error multiple context selectedValue cannot be reassigned (TS2540)
  ctx.selectedValue.value = ['bug']
} else {
  ctx.selectedValue.value = 'a'
  ctx.selectedValue.value = undefined
  // @ts-expect-error narrowed single context rejects array assignment (TS2322)
  ctx.selectedValue.value = ['bug']
}

const wideMulti = ref(false)
useGhostSelect({ multiple: wideMulti })

markUsed(
  multiVal,
  scalarInput,
  multiInput,
  scalarModel,
  multiModel,
  unnarrowedRead,
  unnarrowedValues,
)
