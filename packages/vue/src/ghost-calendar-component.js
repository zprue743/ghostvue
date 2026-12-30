import GhostCalendarSfc from './GhostCalendar.vue';
/**
 * Headless calendar: the `GhostCalendar.vue` SFC itself, re-typed so that
 * `h(GhostCalendar<'range'>, …)` and `h(GhostCalendar<'multiple'>, …)` must
 * also pass `selectionMode`, the prop that makes the calendar emit that shape.
 * Templates and `h(GhostCalendar, …)` without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-calendar.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostCalendar = GhostCalendarSfc;
