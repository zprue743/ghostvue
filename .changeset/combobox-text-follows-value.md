---
'@ghostvue/vue': patch
---

`GhostCombobox` no longer keeps the old label in the input after its value is cleared or replaced. In single mode, when your app sets `modelValue` to `undefined` or to another option, or the user deselects with `allowDeselect`, the input text now follows the value and `update:search` is emitted. Text the user is still typing is left alone.
