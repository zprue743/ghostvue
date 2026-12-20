import GhostSliderSfc from './GhostSlider.vue'

/*
 * `h(GhostSlider<true>, …)` picks `Range` directly instead of inferring it
 * from `range`. Without `range` the slider runs in single mode and emits
 * numbers to a tuple handler, so that instantiation must pass `range: true`.
 * Other type arguments add no requirement; the tuple wrapper keeps `boolean`
 * from distributing into one. Mirrors the themed GhostSlider.
 */
type ExplicitSliderArgProps<Range extends boolean> = [Range] extends [true]
  ? { range: true }
  : unknown

type Sfc<Range extends boolean> = typeof GhostSliderSfc<Range>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless slider: the `GhostSlider.vue` SFC itself, re-typed so that
 * `h(GhostSlider<true>, …)` must also pass `range: true`, the prop that makes
 * the slider emit a tuple. Templates and `h(GhostSlider, …)` without a type
 * argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-slider.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostSlider = GhostSliderSfc as <Range extends boolean = false>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Range>>[0] & ExplicitSliderArgProps<Range>,
  ...rest: Tail<Parameters<Sfc<Range>>>
) => ReturnType<Sfc<Range>>
