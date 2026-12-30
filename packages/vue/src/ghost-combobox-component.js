import GhostComboboxSfc from './GhostCombobox.vue';
/**
 * Headless combobox: the `GhostCombobox.vue` SFC itself, re-typed so that
 * `h(GhostCombobox<true>, …)` must also pass `multiple: true`, the prop that
 * makes the combobox emit an array. Templates and `h(GhostCombobox, …)` without
 * a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-combobox.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostCombobox = GhostComboboxSfc;
