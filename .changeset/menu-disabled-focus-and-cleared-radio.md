---
'@ghostvue/vue': patch
---

Fix two keyboard and state gaps in `GhostDropdownMenu`, `GhostContextMenu` and `GhostMenubar`. Arrow keys now continue from the focused item when it becomes disabled while the menu is open, instead of starting from the top. A radio group whose `modelValue` is set back to `undefined` now shows no checked item.
