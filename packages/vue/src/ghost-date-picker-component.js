import GhostDatePickerSfc from './GhostDatePicker.vue';
/**
 * Headless date picker: the `GhostDatePicker.vue` SFC itself, re-typed so that
 * `h(GhostDatePicker<'range'>, …)` must also pass `selectionMode: 'range'`, the
 * prop that makes the date picker emit a range. Templates and
 * `h(GhostDatePicker, …)` without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-date-picker.ts`
// because the SFC imports that module. See `ghost-select-component.ts`.
export const GhostDatePicker = GhostDatePickerSfc;
