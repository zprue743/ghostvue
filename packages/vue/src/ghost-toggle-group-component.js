import GhostToggleGroupSfc from './GhostToggleGroup.vue';
/**
 * Headless toggle group: the `GhostToggleGroup.vue` SFC itself, re-typed so that
 * `h(GhostToggleGroup<'multiple'>, …)` must also pass `type: 'multiple'`, the prop that
 * makes it emit an array. Templates and `h(GhostToggleGroup, …)` without a type argument
 * are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-toggle-group.ts` because the SFC
// imports that module. See `ghost-select-component.ts`.
export const GhostToggleGroup = GhostToggleGroupSfc;
