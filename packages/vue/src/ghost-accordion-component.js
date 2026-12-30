import GhostAccordionSfc from './GhostAccordion.vue';
/**
 * Headless accordion: the `GhostAccordion.vue` SFC itself, re-typed so that
 * `h(GhostAccordion<'multiple'>, …)` must also pass `type: 'multiple'`, the prop that
 * makes it emit an array. Templates and `h(GhostAccordion, …)` without a type argument
 * are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-accordion.ts` because the SFC
// imports that module. See `ghost-select-component.ts`.
export const GhostAccordion = GhostAccordionSfc;
