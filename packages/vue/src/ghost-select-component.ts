import GhostSelectSfc from './GhostSelect.vue'
import type { GhostSelectValueInput } from './ghost-select'

/*
 * Props an explicit instantiation must pass to earn its narrowed payload.
 * Templates infer `Multiple` and `Seed` from `multiple` and `defaultValue`,
 * but `h(GhostSelect<true>, …)` or `h(GhostSelect<false, string>, …)` picks
 * them directly. Without `multiple` the select runs in scalar mode and emits
 * strings; without a string `defaultValue` a native form reset emits
 * `undefined`. Each branch is `unknown` (no requirement) whenever the type
 * arguments do not narrow the payload, so inferred and default uses are
 * unchanged. The tuple wrappers stop `boolean` and `string | undefined` from
 * distributing into a requirement. Mirrors the themed GhostSelect.
 */
type ExplicitSelectArgProps<Multiple extends boolean, Seed> = ([
  Multiple,
] extends [true]
  ? { multiple: true }
  : unknown) &
  ([Seed] extends [string] ? { defaultValue: Seed } : unknown)

type Sfc<
  Multiple extends boolean,
  Seed extends GhostSelectValueInput<Multiple> | undefined,
> = typeof GhostSelectSfc<Multiple, Seed>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless select root: the `GhostSelect.vue` SFC itself, re-typed so that a
 * render function passing explicit type arguments must also pass the prop
 * that makes the component emit the narrowed payload.
 * `h(GhostSelect<true>, …)` requires `multiple: true` and
 * `h(GhostSelect<false, string>, …)` requires a string `defaultValue`.
 * Templates and `h(GhostSelect, …)` without type arguments are unchanged.
 */
// A generic SFC is typed as a function, so the requirement is intersected
// into its props parameter. This module only re-types the SFC (no runtime
// wrapper), and it lives apart from `ghost-select.ts` because the SFC imports
// that module, so importing the SFC there would create a cycle.
export const GhostSelect = GhostSelectSfc as <
  Multiple extends boolean = false,
  Seed extends GhostSelectValueInput<Multiple> | undefined =
    GhostSelectValueInput<Multiple> | undefined,
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Multiple, Seed>>[0] &
    ExplicitSelectArgProps<Multiple, Seed>,
  ...rest: Tail<Parameters<Sfc<Multiple, Seed>>>
) => ReturnType<Sfc<Multiple, Seed>>
