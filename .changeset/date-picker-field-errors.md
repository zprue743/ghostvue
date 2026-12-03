---
'@ghostvue/vue': minor
'@ghostvue/themes': patch
---

`GhostDatePicker` errors now flow into the surrounding `GhostField` and `GhostForm`. A rejected date or range (for example from `validateRange` or `isDateDisabled`) marks the field holding that input invalid and shows the picker's reason in `GhostFieldError`, instead of the form's message for an empty value. A range-wide error goes to the start field only, so it is announced once, and the input links the field's error instead of the picker's own description. Inside `GhostForm`, picker errors block submit, count in `isInvalid`, `fieldErrors`, `getFieldError`, and `issues`, and a submit attempt, `validate()`, or `validateField()` reveals uncommitted drafts and `required`. Rejected or uncommitted drafts can no longer submit a stale committed value. `clearErrors` and `setFieldErrors` do not remove picker errors. Disabled, readonly, and standalone pickers outside a `GhostField` are unchanged. If you render the slot `errors` beside a field yourself, remove that copy to avoid showing the message twice.

The themed `GhostDatePicker` now types its default slot like the headless root, so `errors` is `GhostDatePickerError[]` instead of `any`.
