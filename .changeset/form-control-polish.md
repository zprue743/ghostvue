---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Small fixes for forms:

- `GhostForm` now emits `reset` after its controls have gone back to their defaults. Values that you write in a `@reset` handler stay. Before, a control with `v-model` and no `default-value` replaced them with an empty value.
- The box of a themed `GhostCheckbox` grows with the text size of the page.
- A disabled themed `GhostNumberInput` looks disabled, like the other text fields, and so does the remove button of a `GhostTag` inside a disabled fieldset.
