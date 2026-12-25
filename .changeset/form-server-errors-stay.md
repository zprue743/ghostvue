---
'@ghostvue/vue': patch
---

Keep the errors you set with `setFieldErrors` and `setFormErrors` in a `GhostForm` until they are answered. Before, any edit after a submit replaced them, so "This email is taken" disappeared when the user corrected another field first. A field error now stays until a check runs after that field has changed, and a form error until the next submit or `validate()`. If your app relied on any edit clearing them, call `clearErrors()` in your own handler.
