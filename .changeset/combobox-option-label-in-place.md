---
'@ghostvue/vue': patch
---

`GhostComboboxOption` without `textValue` now follows its rendered text when that text changes in place, such as after a locale switch or once an async label resolves. The closed `GhostComboboxInput` shows the option's current label instead of the one it first rendered. An explicit `textValue` still wins.
