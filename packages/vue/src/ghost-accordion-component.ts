import GhostAccordionSfc from './GhostAccordion.vue'
import type { GhostAccordionType } from './ghost-accordion'

/*
 * `h(GhostAccordion<'multiple'>, …)` picks `Type` directly instead of inferring it from
 * `type`. Without that prop the accordion runs in single mode and emits one string
 * to an array handler, so that instantiation must pass it. Other type arguments
 * add no requirement. Mirrors the themed GhostAccordion.
 */
type ExplicitAccordionArgProps<Type extends GhostAccordionType> = [
  Type,
] extends ['multiple']
  ? { type: 'multiple' }
  : unknown

type Sfc<Type extends GhostAccordionType> = typeof GhostAccordionSfc<Type>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless accordion: the `GhostAccordion.vue` SFC itself, re-typed so that
 * `h(GhostAccordion<'multiple'>, …)` must also pass `type: 'multiple'`, the prop that
 * makes it emit an array. Templates and `h(GhostAccordion, …)` without a type argument
 * are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-accordion.ts` because the SFC
// imports that module. See `ghost-select-component.ts`.
export const GhostAccordion = GhostAccordionSfc as <
  Type extends GhostAccordionType = 'single',
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Type>>[0] & ExplicitAccordionArgProps<Type>,
  ...rest: Tail<Parameters<Sfc<Type>>>
) => ReturnType<Sfc<Type>>
