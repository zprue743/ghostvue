---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostInput` accepts `type="date"`, the device's own date field. The model is an ISO date such as `2026-03-15`, or `''` while no complete date is entered, and a half-typed date is never erased. The themed field has the height of the other inputs. In the type `GhostInputRootProps` of `useGhostInput`, `value` is now optional, because it is absent for a date.
