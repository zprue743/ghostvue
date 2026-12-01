---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDropdownMenuCheckboxItem`, `GhostContextMenuCheckboxItem` and `GhostMenubarCheckboxItem` now accept plain `v-model` (`modelValue` / `update:modelValue`) alongside `v-model:checked`, matching `GhostCheckbox` and `GhostSwitch`. Before this, plain `v-model` compiled, type-checked and rendered, but the item ignored it. Every toggle emits both `update:checked` and `update:modelValue`; when both props are bound, `checked` decides the rendered state.
