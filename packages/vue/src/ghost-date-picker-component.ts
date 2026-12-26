import GhostDatePickerSfc from './GhostDatePicker.vue'
import type { GhostDatePickerSelectionMode } from './ghost-date-picker'

/*
 * `h(GhostDatePicker<'range'>, …)` picks `Mode` directly instead of inferring
 * it from `selectionMode`. Without that prop the date picker runs in single
 * mode and emits one date to a range handler, so that instantiation must pass
 * it. Other type arguments add no requirement. Mirrors the themed
 * GhostDatePicker.
 */
type ExplicitDatePickerArgProps<Mode extends GhostDatePickerSelectionMode> = [
  Mode,
] extends ['range']
  ? { selectionMode: 'range' }
  : unknown

type Sfc<Mode extends GhostDatePickerSelectionMode> =
  typeof GhostDatePickerSfc<Mode>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless date picker: the `GhostDatePicker.vue` SFC itself, re-typed so that
 * `h(GhostDatePicker<'range'>, …)` must also pass `selectionMode: 'range'`, the
 * prop that makes the date picker emit a range. Templates and
 * `h(GhostDatePicker, …)` without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-date-picker.ts`
// because the SFC imports that module. See `ghost-select-component.ts`.
export const GhostDatePicker = GhostDatePickerSfc as <
  Mode extends GhostDatePickerSelectionMode = 'single',
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Mode>>[0] & ExplicitDatePickerArgProps<Mode>,
  ...rest: Tail<Parameters<Sfc<Mode>>>
) => ReturnType<Sfc<Mode>>
