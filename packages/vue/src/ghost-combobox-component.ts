import GhostComboboxSfc from './GhostCombobox.vue'

/*
 * `h(GhostCombobox<true>, …)` picks `Multiple` directly instead of inferring it
 * from `multiple`. Without `multiple` the combobox holds one value and emits
 * strings to an array handler, so that instantiation must pass
 * `multiple: true`. Other type arguments add no requirement; the tuple wrapper
 * keeps `boolean` from distributing into one. Mirrors the themed GhostCombobox.
 */
type ExplicitComboboxArgProps<Multiple extends boolean> = [Multiple] extends [
  true,
]
  ? { multiple: true }
  : unknown

type Sfc<Multiple extends boolean> = typeof GhostComboboxSfc<Multiple>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless combobox: the `GhostCombobox.vue` SFC itself, re-typed so that
 * `h(GhostCombobox<true>, …)` must also pass `multiple: true`, the prop that
 * makes the combobox emit an array. Templates and `h(GhostCombobox, …)` without
 * a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-combobox.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostCombobox = GhostComboboxSfc as <
  Multiple extends boolean = false,
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Multiple>>[0] & ExplicitComboboxArgProps<Multiple>,
  ...rest: Tail<Parameters<Sfc<Multiple>>>
) => ReturnType<Sfc<Multiple>>
