---
'@ghostvue/vue': minor
---

`GhostForm` and `useGhostForm` add `validateFields(paths, options?)` to check a wizard step in one schema pass. It resolves with `valid`, `invalid` (with the step's issues) or `superseded`, which never means valid. An edit, a blur or `validateField()` during the check makes it wait for that newer check instead of answering for old values, and `{ focusInvalid: true }` moves the focus to the first invalid control of the step only. It is on the composable, the default slot and the template ref, with the new types `GhostFormValidateFieldsResult` and `GhostFormValidateFieldsOptions`. Nothing existing changes.
