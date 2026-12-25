---
'@ghostvue/vue': patch
---

A control in `GhostField` stays linked to its hint or error when one `GhostFieldDescription` or `GhostFieldError` replaces another, for example with `v-if` and `v-else`. Before, `aria-describedby` could lose the new part, so screen readers did not announce it.
