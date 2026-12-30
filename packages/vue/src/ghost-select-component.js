import GhostSelectSfc from './GhostSelect.vue';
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
export const GhostSelect = GhostSelectSfc;
