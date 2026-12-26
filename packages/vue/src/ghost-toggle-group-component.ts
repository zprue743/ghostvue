import GhostToggleGroupSfc from './GhostToggleGroup.vue'
import type { GhostToggleGroupType } from './ghost-toggle-group'

/*
 * `h(GhostToggleGroup<'multiple'>, …)` picks `Type` directly instead of inferring it from
 * `type`. Without that prop the toggle group runs in single mode and emits one string
 * to an array handler, so that instantiation must pass it. Other type arguments
 * add no requirement. Mirrors the themed GhostToggleGroup.
 */
type ExplicitToggleGroupArgProps<Type extends GhostToggleGroupType> = [
  Type,
] extends ['multiple']
  ? { type: 'multiple' }
  : unknown

type Sfc<
  Type extends GhostToggleGroupType,
  Value extends string,
> = typeof GhostToggleGroupSfc<Type, Value>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless toggle group: the `GhostToggleGroup.vue` SFC itself, re-typed so that
 * `h(GhostToggleGroup<'multiple'>, …)` must also pass `type: 'multiple'`, the prop that
 * makes it emit an array. Templates and `h(GhostToggleGroup, …)` without a type argument
 * are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-toggle-group.ts` because the SFC
// imports that module. See `ghost-select-component.ts`.
export const GhostToggleGroup = GhostToggleGroupSfc as <
  Type extends GhostToggleGroupType = 'single',
  Value extends string = string,
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Type, Value>>[0] & ExplicitToggleGroupArgProps<Type>,
  ...rest: Tail<Parameters<Sfc<Type, Value>>>
) => ReturnType<Sfc<Type, Value>>
