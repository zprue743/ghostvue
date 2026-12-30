import GhostSliderSfc from './GhostSlider.vue';
/**
 * Headless slider: the `GhostSlider.vue` SFC itself, re-typed so that
 * `h(GhostSlider<true>, …)` must also pass `range: true`, the prop that makes
 * the slider emit a tuple. Templates and `h(GhostSlider, …)` without a type
 * argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-slider.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostSlider = GhostSliderSfc;
