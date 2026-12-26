---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Write a labelled `GhostField` in one step: `label`, `description` and `error` are now props, and the new `control` slot prop connects the control without a `GhostFieldControl`. The `labelId` slot prop names a radio group, checkbox group or slider. The parts keep working as before.

A stray `label`, `description` or `error` attribute on `GhostField` used to land on the root element. It now shows as text in the field.
